/**
 * El estado completo de una noche. Son datos planos y serializables: se copian con
 * structuredClone, se guardan en la historia para rebobinar y se comparan por hash en las pruebas.
 * El mapa no cambia durante la noche; lo que deriva vive fuera de él (objetivo, faroles).
 */

import { crearRng, type EstadoRng } from '@/core/rng';
import { dirDesdeVector, iguales, indice, type Dir8, type Vec } from '@/core/tipos';
import { generarCiudad, type Mapa, type Puerta } from '@/gen/ciudad';
import { generarRutina, type Rutina } from '@/gen/rutina';
import { alcanceEnPasos, buscarCamino } from '@/sim/camino';
import { DISTANCIA_ALCANCE, DISTANCIA_INICIAL } from '@/sim/constantes';
import { estaIluminado, calcularLuz } from '@/sim/mirada';

export type Fase = 'jugando' | 'alcanzado' | 'escapado';

/** Dónde está alguien y de dónde viene, para que el render interpole. */
export interface Cuerpo {
  readonly pos: Vec;
  readonly dir: Dir8;
  /** De dónde salió en su último paso. Igual a `pos` si apareció ahí (deriva o inicio). */
  readonly posAnterior: Vec;
  /** Tick en que empezó el último paso y cuánto dura. */
  readonly tickPaso: number;
  readonly duracionPaso: number;
}

export type FaseDeriva = 'estable' | 'temblando';

export interface EstadoDeriva {
  readonly fase: FaseDeriva;
  readonly ticksSinMirar: number;
  readonly ticksTemblando: number;
}

export type Vigilante = Cuerpo;

export interface Objetivo extends Cuerpo {
  readonly rutina: Rutina;
  /** Índice en `rutina.paradas` de la parada hacia la que va o en la que está. */
  readonly parada: number;
  /** Ticks que le quedan adentro de la parada actual. */
  readonly esperando: number;
  /** Celdas que le faltan hasta la parada. Vacío si hay que recalcular. */
  readonly camino: readonly Vec[];
  readonly deriva: EstadoDeriva;
  readonly visto: boolean;
}

export interface Farol {
  readonly id: number;
  readonly pos: Vec;
  readonly deriva: EstadoDeriva;
}

export type Evento =
  | { readonly tipo: 'aviso'; readonly que: 'objetivo' | 'farol'; readonly id: number }
  | { readonly tipo: 'colapso'; readonly que: 'objetivo' | 'farol'; readonly id: number }
  | { readonly tipo: 'deriva'; readonly que: 'objetivo' | 'farol'; readonly id: number; readonly de: Vec; readonly a: Vec }
  | { readonly tipo: 'alcanzado' }
  | { readonly tipo: 'escapado' };

export interface Estado {
  readonly semilla: string;
  readonly tick: number;
  readonly fase: Fase;
  readonly mapa: Mapa;
  readonly vigilante: Vigilante;
  readonly objetivo: Objetivo;
  readonly faroles: readonly Farol[];
  /** Cuánta luz del cono hay en cada celda, 0 a 255. Indexado como el mapa. */
  readonly luz: Uint8Array;
  /** Lo que pasó en el último tick, para que el render y el audio lo anuncien. */
  readonly eventos: readonly Evento[];
  /** El generador de la deriva, con su estado al día. */
  readonly rngDeriva: EstadoRng;
}

/** Cuántas posiciones iniciales se prueban, como mucho, buscando una con el objetivo a la vista. */
const INTENTOS_DE_VISTA = 40;

export const DERIVA_ESTABLE: EstadoDeriva = { fase: 'estable', ticksSinMirar: 0, ticksTemblando: 0 };

function cuerpoQuieto(pos: Vec, dir: Dir8): Cuerpo {
  return { pos, dir, posAnterior: pos, tickPaso: 0, duracionPaso: 1 };
}

/**
 * Elige dónde empieza el vigilante: a unos pasos del objetivo, viéndolo si se puede, y nunca
 * sobre el camino que el objetivo va a hacer primero ni delante de él (para que no se lo lleve
 * por delante). Si el mapa no da para tanto, se relajan las condiciones de a una, pero nunca
 * empieza encima del objetivo.
 */
function elegirInicioVigilante(mapa: Mapa, objetivo: Vec, primerDestino: Vec, rng: ReturnType<typeof crearRng>): Cuerpo {
  const primerCamino = buscarCamino(mapa, objetivo, primerDestino) ?? [];
  const evitar = new Set<number>();
  for (const c of primerCamino) {
    const r = mapa.escala;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) evitar.add(indice(c.x + dx, c.y + dy, mapa.ancho));
  }
  const distanciaAlDestino = alcanceEnPasos(mapa, primerDestino, mapa.ancho + mapa.alto);
  const minimaAlDestino = distanciaAlDestino.get(indice(objetivo.x, objetivo.y, mapa.ancho)) ?? primerCamino.length;

  // Primero se busca detrás, cada vez más lejos; si no hay (la casa está en un rincón), al costado;
  // recién después se relajan las demás condiciones.
  const intentos: Array<{ radio: number; filtro: (i: number, pasos: number) => boolean }> = [];
  for (const margen of [3 * mapa.escala, 0, -3 * mapa.escala]) {
    for (const radio of [DISTANCIA_INICIAL.max, DISTANCIA_INICIAL.max + 4 * mapa.escala, DISTANCIA_INICIAL.max + 8 * mapa.escala]) {
      intentos.push({
        radio,
        filtro: (i, pasos) =>
          pasos >= DISTANCIA_INICIAL.min && !evitar.has(i) && (distanciaAlDestino.get(i) ?? Infinity) >= minimaAlDestino + margen,
      });
    }
  }
  intentos.push(
    { radio: DISTANCIA_INICIAL.max, filtro: (i, pasos) => pasos >= DISTANCIA_INICIAL.min && !evitar.has(i) },
    { radio: DISTANCIA_INICIAL.max, filtro: (_i, pasos) => pasos >= DISTANCIA_INICIAL.min },
    { radio: DISTANCIA_INICIAL.max, filtro: (_i, pasos) => pasos > DISTANCIA_ALCANCE },
  );
  for (const { radio, filtro } of intentos) {
    const candidatas: Vec[] = [];
    for (const [i, pasos] of alcanceEnPasos(mapa, objetivo, radio)) {
      if (filtro(i, pasos)) candidatas.push({ x: i % mapa.ancho, y: Math.floor(i / mapa.ancho) });
    }
    if (candidatas.length === 0) continue;
    candidatas.sort((a, b) => a.y - b.y || a.x - b.x);
    // Se prueban en orden mezclado hasta encontrar una desde la que se vea al objetivo.
    // Calcular la luz es caro, así que no se prueban todas.
    const mezcladas = rng.mezclar(candidatas);
    for (const pos of mezcladas.slice(0, INTENTOS_DE_VISTA)) {
      const dir = dirDesdeVector(objetivo.x - pos.x, objetivo.y - pos.y);
      if (estaIluminado(calcularLuz(mapa, pos, dir), mapa, objetivo)) return cuerpoQuieto(pos, dir);
    }
    const pos = mezcladas[0] as Vec;
    return cuerpoQuieto(pos, dirDesdeVector(objetivo.x - pos.x, objetivo.y - pos.y));
  }
  throw new Error('no hay dónde poner al vigilante');
}

export function crearEstado(semilla: string): Estado {
  const raiz = crearRng(semilla);
  const mapa = generarCiudad(raiz.bifurcar('ciudad'));
  const rutina = generarRutina(raiz.bifurcar('rutina'), mapa);
  const casa = mapa.puertas[rutina.casa] as Puerta;

  const objetivoPos = casa.frente;
  const primeraParada = mapa.puertas[rutina.paradas[0]?.puerta ?? rutina.casa] as Puerta;
  const vigilante = elegirInicioVigilante(mapa, objetivoPos, primeraParada.pos, raiz.bifurcar('inicio'));
  const objetivo: Objetivo = {
    ...cuerpoQuieto(objetivoPos, 2),
    rutina,
    parada: 0,
    esperando: 0,
    camino: [],
    deriva: DERIVA_ESTABLE,
    visto: false,
  };
  const faroles: Farol[] = mapa.faroles.map((pos, id) => ({ id, pos, deriva: DERIVA_ESTABLE }));

  const luz = calcularLuz(mapa, vigilante.pos, vigilante.dir);
  return {
    semilla,
    tick: 0,
    fase: 'jugando',
    mapa,
    vigilante,
    objetivo: { ...objetivo, visto: estaIluminado(luz, mapa, objetivo.pos) },
    faroles,
    luz,
    eventos: [],
    rngDeriva: raiz.bifurcar('deriva').estado(),
  };
}

export function puertaDeParada(estado: Estado, indiceParada: number): Puerta {
  const parada = estado.objetivo.rutina.paradas[indiceParada];
  if (!parada) throw new Error(`parada ${indiceParada} fuera de la rutina`);
  return estado.mapa.puertas[parada.puerta] as Puerta;
}

export function objetivoEstaEnParada(estado: Estado): boolean {
  return iguales(estado.objetivo.pos, puertaDeParada(estado, estado.objetivo.parada).pos);
}
