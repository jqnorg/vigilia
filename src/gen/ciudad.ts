/**
 * Generador de un pedazo de ciudad: calles, manzanas, puertas y esquinas con faroles.
 * Todo sale del rng que recibe; no toca nada del navegador.
 *
 * El trazado (damero, diagonales, irregular; ver `trazados.ts`) decide la forma de las calles.
 * Se piensa en cuadras y se guarda en celdas finas (ver core/escala.ts): `Mapa.ancho` y
 * `Mapa.alto` están en celdas, que es en lo que se mueve todo el mundo.
 * Sobre esa forma, acá se detectan las manzanas, se les ponen puertas que dan a una celda
 * de calle (el "frente") y se marcan las esquinas donde puede haber un farol.
 */

import { ESCALA } from '@/core/escala';
import type { Rng } from '@/core/rng';
import { DIRECCIONES, distanciaPasos, esDiagonal, indice, iguales, mover, type Dir8, type Vec } from '@/core/tipos';
import { CALLE, construirTrazado, TRAZADOS, type Trazado } from '@/gen/trazados';

export type { Trazado } from '@/gen/trazados';
export { TRAZADOS } from '@/gen/trazados';

export const CELDA = {
  calle: 0,
  pared: 1,
  puerta: 2,
} as const;
export type TipoCelda = (typeof CELDA)[keyof typeof CELDA];

export const TIPOS_DE_PUERTA = ['casa', 'cafe', 'milonga', 'almacen', 'pension', 'cine'] as const;
export type TipoPuerta = (typeof TIPOS_DE_PUERTA)[number];

export interface Puerta {
  readonly id: number;
  readonly pos: Vec;
  readonly tipo: TipoPuerta;
  /** La celda de calle a la que da la puerta. */
  readonly frente: Vec;
}

/** Una manzana: un grupo conexo de celdas de pared, con su caja. */
export interface Manzana {
  readonly id: number;
  readonly celdas: readonly number[];
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

/** Lo mínimo para preguntar por celdas y movimiento. Un Mapa lo cumple. */
export interface Grilla {
  readonly ancho: number;
  readonly alto: number;
  readonly celdas: Uint8Array;
}

export interface Mapa extends Grilla {
  readonly trazado: Trazado;
  /** Celdas por cuadra. */
  readonly escala: number;
  readonly manzanas: readonly Manzana[];
  readonly puertas: readonly Puerta[];
  /** Celdas de calle pegadas a una esquina de manzana: donde puede haber un farol. */
  readonly esquinas: readonly Vec[];
  /** Esquinas que tienen farol al empezar la noche. */
  readonly faroles: readonly Vec[];
}

export interface OpcionesCiudad {
  /** Tamaño en cuadras. */
  readonly ancho: number;
  readonly alto: number;
  /** Celdas por cuadra. Si no se indica, ESCALA. */
  readonly escala?: number;
  /** Si no se indica, lo elige la semilla. */
  readonly trazado?: Trazado;
}

export const OPCIONES_ARRABAL: OpcionesCiudad = { ancho: 60, alto: 40 };

const PROPORCION_FAROLES = 0.35;
/** Un farol cada tantas cuadras de mapa, como tope: las diagonales producen esquinas de más. */
const CUADRAS_POR_FAROL = 60;
/** Manzanas más chicas que esto, en cuadras, no tienen puerta. */
const MANZANA_MINIMA_CON_PUERTA = 8;
const PUERTAS_MINIMAS = 4;
/** Distancia mínima entre puertas y entre esquinas, en cuadras. */
const SEPARACION_PUERTAS = 2;
const SEPARACION_ESQUINAS = 2;

const ORTOGONALES: readonly Vec[] = [DIRECCIONES[0]!, DIRECCIONES[2]!, DIRECCIONES[4]!, DIRECCIONES[6]!];

export function celda(grilla: Grilla, pos: Vec): TipoCelda {
  if (pos.x < 0 || pos.y < 0 || pos.x >= grilla.ancho || pos.y >= grilla.alto) return CELDA.pared;
  return grilla.celdas[indice(pos.x, pos.y, grilla.ancho)] as TipoCelda;
}

export function esTransitable(grilla: Grilla, pos: Vec): boolean {
  const c = celda(grilla, pos);
  return c === CELDA.calle || c === CELDA.puerta;
}

/** Deja pasar la luz: todo menos las paredes. */
export function dejaPasarLuz(grilla: Grilla, pos: Vec): boolean {
  return celda(grilla, pos) !== CELDA.pared;
}

/**
 * Regla de movimiento del juego, para todos los que caminan: el destino tiene que ser
 * transitable y, en diagonal, no se cortan esquinas (las dos celdas ortogonales también).
 */
export function puedeMoverse(grilla: Grilla, desde: Vec, dir: Dir8): boolean {
  const destino = mover(desde, dir);
  if (!esTransitable(grilla, destino)) return false;
  if (!esDiagonal(dir)) return true;
  const d = DIRECCIONES[dir] as Vec;
  return esTransitable(grilla, { x: desde.x + d.x, y: desde.y }) && esTransitable(grilla, { x: desde.x, y: desde.y + d.y });
}

/** Las celdas que se alcanzan caminando desde `origen`, con la regla de movimiento. */
export function alcanzables(grilla: Grilla, origen: Vec): Set<number> {
  const vistas = new Set<number>();
  const cola: Vec[] = [origen];
  vistas.add(indice(origen.x, origen.y, grilla.ancho));
  for (let cabeza = 0; cabeza < cola.length; cabeza++) {
    const actual = cola[cabeza] as Vec;
    for (let dir = 0; dir < 8; dir++) {
      if (!puedeMoverse(grilla, actual, dir as Dir8)) continue;
      const siguiente = mover(actual, dir as Dir8);
      const i = indice(siguiente.x, siguiente.y, grilla.ancho);
      if (vistas.has(i)) continue;
      vistas.add(i);
      cola.push(siguiente);
    }
  }
  return vistas;
}

function desdeIndice(i: number, ancho: number): Vec {
  return { x: i % ancho, y: Math.floor(i / ancho) };
}

/** Deja una sola red de calles: la más grande. Los retazos aislados pasan a ser manzana. */
function quedarseConLaRedMasGrande(grilla: Grilla): void {
  const vistas = new Set<number>();
  let mejor: Set<number> | null = null;
  for (let i = 0; i < grilla.celdas.length; i++) {
    if (grilla.celdas[i] !== CELDA.calle || vistas.has(i)) continue;
    const red = alcanzables(grilla, desdeIndice(i, grilla.ancho));
    for (const j of red) vistas.add(j);
    if (mejor === null || red.size > mejor.size) mejor = red;
  }
  if (mejor === null) throw new Error('trazado sin calles');
  for (let i = 0; i < grilla.celdas.length; i++) {
    if (grilla.celdas[i] === CELDA.calle && !mejor.has(i)) grilla.celdas[i] = CELDA.pared;
  }
}

/** Agrupa las celdas de pared en manzanas (conexión ortogonal). */
function detectarManzanas(grilla: Grilla): Manzana[] {
  const manzanaDe = new Int32Array(grilla.celdas.length).fill(-1);
  const manzanas: Manzana[] = [];
  for (let i = 0; i < grilla.celdas.length; i++) {
    if (grilla.celdas[i] !== CELDA.pared || manzanaDe[i] !== -1) continue;
    const id = manzanas.length;
    const celdas: number[] = [];
    const cola = [i];
    manzanaDe[i] = id;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    while (cola.length > 0) {
      const j = cola.pop() as number;
      celdas.push(j);
      const p = desdeIndice(j, grilla.ancho);
      x0 = Math.min(x0, p.x);
      y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x);
      y1 = Math.max(y1, p.y);
      for (const d of ORTOGONALES) {
        const q = { x: p.x + d.x, y: p.y + d.y };
        if (q.x < 0 || q.y < 0 || q.x >= grilla.ancho || q.y >= grilla.alto) continue;
        const k = indice(q.x, q.y, grilla.ancho);
        if (grilla.celdas[k] !== CELDA.pared || manzanaDe[k] !== -1) continue;
        manzanaDe[k] = id;
        cola.push(k);
      }
    }
    celdas.sort((a, b) => a - b);
    manzanas.push({ id, celdas, x: x0, y: y0, ancho: x1 - x0 + 1, alto: y1 - y0 + 1 });
  }
  return manzanas;
}

/**
 * Dónde puede ir una puerta en una manzana: una celda de pared con una sola celda de calle
 * pegada (el frente) y pared a los dos lados, para que esté en un tramo recto y no en una esquina.
 */
function candidatasAPuerta(grilla: Grilla, manzana: Manzana): Array<{ pos: Vec; frente: Vec }> {
  const candidatas: Array<{ pos: Vec; frente: Vec }> = [];
  for (const i of manzana.celdas) {
    const pos = desdeIndice(i, grilla.ancho);
    const frentes = ORTOGONALES.filter((d) => celda(grilla, { x: pos.x + d.x, y: pos.y + d.y }) === CELDA.calle);
    if (frentes.length !== 1) continue;
    const d = frentes[0] as Vec;
    const lado1 = { x: pos.x + d.y, y: pos.y + d.x };
    const lado2 = { x: pos.x - d.y, y: pos.y - d.x };
    if (celda(grilla, lado1) !== CELDA.pared || celda(grilla, lado2) !== CELDA.pared) continue;
    candidatas.push({ pos, frente: { x: pos.x + d.x, y: pos.y + d.y } });
  }
  return candidatas;
}

function elegirPuertas(rng: Rng, grilla: Grilla, manzanas: readonly Manzana[], escala: number): Puerta[] {
  const elegidas: Array<{ pos: Vec; frente: Vec }> = [];
  const separacion = SEPARACION_PUERTAS * escala;
  for (const manzana of manzanas) {
    if (manzana.celdas.length < MANZANA_MINIMA_CON_PUERTA * escala * escala) continue;
    const candidatas = candidatasAPuerta(grilla, manzana);
    if (candidatas.length === 0) continue;
    const cantidad = rng.entero(1, 1 + Math.min(2, Math.floor(candidatas.length / (10 * escala))));
    let puestas = 0;
    for (const c of rng.mezclar(candidatas)) {
      if (puestas >= cantidad) break;
      // Puertas separadas entre sí, también entre manzanas vecinas.
      if (elegidas.some((e) => distanciaPasos(e.pos, c.pos) < separacion)) continue;
      elegidas.push(c);
      puestas++;
    }
  }
  if (elegidas.length < PUERTAS_MINIMAS) throw new Error(`mapa con pocas puertas: ${elegidas.length}`);

  // Tipos: una sola casa (la del objetivo) y el resto repartido entre los demás tipos.
  const otrosTipos = TIPOS_DE_PUERTA.filter((t) => t !== 'casa');
  const orden = rng.mezclar(elegidas);
  return orden.map((p, id) => ({
    id,
    pos: p.pos,
    frente: p.frente,
    tipo: id === 0 ? 'casa' : rng.elegir(otrosTipos),
  }));
}

/** Una esquina: celda de calle con una celda de manzana en diagonal y calle en las dos ortogonales. */
function detectarEsquinas(grilla: Grilla): Vec[] {
  const esquinas: Vec[] = [];
  for (let i = 0; i < grilla.celdas.length; i++) {
    if (grilla.celdas[i] !== CELDA.calle) continue;
    const pos = desdeIndice(i, grilla.ancho);
    let esEsquina = false;
    for (let d = 1; d < 8 && !esEsquina; d += 2) {
      const diag = DIRECCIONES[d] as Vec;
      if (celda(grilla, { x: pos.x + diag.x, y: pos.y + diag.y }) !== CELDA.pared) continue;
      if (pos.x + diag.x < 0 || pos.y + diag.y < 0 || pos.x + diag.x >= grilla.ancho || pos.y + diag.y >= grilla.alto) continue;
      if (celda(grilla, { x: pos.x + diag.x, y: pos.y }) !== CELDA.calle) continue;
      if (celda(grilla, { x: pos.x, y: pos.y + diag.y }) !== CELDA.calle) continue;
      esEsquina = true;
    }
    if (esEsquina) esquinas.push(pos);
  }
  return esquinas;
}

/**
 * Un chaflán o una diagonal producen muchas esquinas pegadas (cada escalón cuenta).
 * Se queda con una por grupo: recorre en orden y descarta las que caen cerca de una ya elegida.
 */
function agruparEsquinas(esquinas: readonly Vec[], separacion: number): Vec[] {
  const elegidas: Vec[] = [];
  for (const e of esquinas) {
    if (elegidas.every((o) => distanciaPasos(o, e) >= separacion)) elegidas.push(e);
  }
  return elegidas;
}

export function generarCiudad(rng: Rng, opciones: OpcionesCiudad = OPCIONES_ARRABAL): Mapa {
  const escala = opciones.escala ?? ESCALA;
  const ancho = opciones.ancho * escala;
  const alto = opciones.alto * escala;
  const trazado = opciones.trazado ?? rng.elegir(TRAZADOS);

  const mascara = construirTrazado(trazado, rng.bifurcar(`trazado-${trazado}`), opciones.ancho, opciones.alto, escala);
  const celdas = new Uint8Array(ancho * alto);
  for (let i = 0; i < celdas.length; i++) celdas[i] = mascara[i] === CALLE ? CELDA.calle : CELDA.pared;
  const grilla: Grilla = { ancho, alto, celdas };
  quedarseConLaRedMasGrande(grilla);

  const manzanas = detectarManzanas(grilla);
  const puertas = elegirPuertas(rng, grilla, manzanas, escala);
  for (const p of puertas) celdas[indice(p.pos.x, p.pos.y, ancho)] = CELDA.puerta;

  const esquinas = agruparEsquinas(detectarEsquinas(grilla), SEPARACION_ESQUINAS * escala);
  const cantidadFaroles = Math.max(
    1,
    Math.min(Math.round(esquinas.length * PROPORCION_FAROLES), Math.round((opciones.ancho * opciones.alto) / CUADRAS_POR_FAROL)),
  );
  const faroles = rng.mezclar(esquinas).slice(0, cantidadFaroles);

  const mapa: Mapa = { ancho, alto, celdas, trazado, escala, manzanas, puertas, esquinas, faroles };
  verificarMapa(mapa);
  return mapa;
}

/** Comprobaciones de forma. Si fallan es un bug del generador, no un mapa "difícil". */
function verificarMapa(mapa: Mapa): void {
  if (mapa.puertas.filter((p) => p.tipo === 'casa').length !== 1) throw new Error('mapa sin casa única');
  for (const p of mapa.puertas) {
    if (celda(mapa, p.frente) !== CELDA.calle) throw new Error(`puerta ${p.id} sin frente de calle`);
    if (iguales(p.pos, p.frente)) throw new Error(`puerta ${p.id} con frente sobre sí misma`);
  }
  const primeraCalle = mapa.puertas[0]?.frente as Vec;
  const conectadas = alcanzables(mapa, primeraCalle);
  for (let i = 0; i < mapa.celdas.length; i++) {
    const c = mapa.celdas[i];
    if ((c === CELDA.calle || c === CELDA.puerta) && !conectadas.has(i)) {
      throw new Error(`celda transitable aislada en el índice ${i}`);
    }
  }
}
