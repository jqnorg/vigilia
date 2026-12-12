/**
 * Un paso de la simulación: `paso(estado, input)` devuelve el estado siguiente y no toca el anterior.
 * Orden: tiempo, vigilante, objetivo, mirada, deriva, alcance.
 */

import { rngDesdeEstado } from '@/core/rng';
import { distanciaPasos, esDiagonal, iguales, mover, type Dir8, type Vec } from '@/core/tipos';
import { puedeMoverse } from '@/gen/ciudad';
import { buscarCamino } from '@/sim/camino';
import { CADENCIA, DISTANCIA_ALCANCE } from '@/sim/constantes';
import { avanzarDeriva, derivarFarol, derivarObjetivo } from '@/sim/deriva';
import { puertaDeParada, type Cuerpo, type Estado, type Evento, type Farol, type Objetivo } from '@/sim/estado';
import { calcularLuz, estaIluminado } from '@/sim/mirada';

export interface Input {
  /** Hacia dónde quiere ir el vigilante este tick, o null si está quieto. */
  readonly dir: Dir8 | null;
}

export const INPUT_QUIETO: Input = { dir: null };

function puedeDarPaso(cuerpo: Cuerpo, tick: number): boolean {
  return tick >= cuerpo.tickPaso + cuerpo.duracionPaso;
}

function darPaso<T extends Cuerpo>(cuerpo: T, dir: Dir8, tick: number, cadencia: { recto: number; diagonal: number }): T {
  return {
    ...cuerpo,
    dir,
    posAnterior: cuerpo.pos,
    pos: mover(cuerpo.pos, dir),
    tickPaso: tick,
    duracionPaso: esDiagonal(dir) ? cadencia.diagonal : cadencia.recto,
  };
}

function avanzarVigilante(estado: Estado, input: Input, tick: number): Estado['vigilante'] {
  const v = estado.vigilante;
  if (input.dir === null) return v;
  if (!puedeDarPaso(v, tick)) return v;
  // Contra una pared o contra el objetivo, sólo gira.
  if (!puedeMoverse(estado.mapa, v.pos, input.dir) || iguales(mover(v.pos, input.dir), estado.objetivo.pos)) {
    return { ...v, dir: input.dir };
  }
  return darPaso(v, input.dir, tick, CADENCIA.vigilante);
}

function avanzarObjetivo(estado: Estado, tick: number, eventos: Evento[]): { objetivo: Objetivo; fase: Estado['fase'] } {
  let o = estado.objetivo;
  if (o.esperando > 0) {
    return { objetivo: { ...o, esperando: o.esperando - 1 }, fase: estado.fase };
  }
  const parada = o.rutina.paradas[o.parada];
  if (!parada) return { objetivo: o, fase: estado.fase };
  const destino = puertaDeParada(estado, o.parada).pos;

  if (iguales(o.pos, destino)) {
    const esUltima = o.parada === o.rutina.paradas.length - 1;
    if (esUltima) {
      eventos.push({ tipo: 'escapado' });
      return { objetivo: o, fase: 'escapado' };
    }
    return { objetivo: { ...o, parada: o.parada + 1, esperando: parada.espera, camino: [] }, fase: estado.fase };
  }

  if (!puedeDarPaso(o, tick)) return { objetivo: o, fase: estado.fase };

  let camino = o.camino;
  if (camino.length === 0 || !puedeMoverse(estado.mapa, o.pos, dirHacia(o.pos, camino[0] as Vec))) {
    const nuevo = buscarCamino(estado.mapa, o.pos, destino);
    if (nuevo === null || nuevo.length === 0) {
      // No debería pasar: el mapa está conectado. Si pasa, el objetivo se queda y se nota en las pruebas.
      return { objetivo: { ...o, camino: [] }, fase: estado.fase };
    }
    camino = nuevo;
  }
  const siguiente = camino[0] as Vec;
  const dir = dirHacia(o.pos, siguiente);
  o = { ...darPaso(o, dir, tick, CADENCIA.objetivo), camino: camino.slice(1) };
  return { objetivo: o, fase: estado.fase };
}

function dirHacia(desde: Vec, hasta: Vec): Dir8 {
  const dx = Math.sign(hasta.x - desde.x);
  const dy = Math.sign(hasta.y - desde.y);
  if (dx === 1 && dy === 0) return 0;
  if (dx === 1 && dy === 1) return 1;
  if (dx === 0 && dy === 1) return 2;
  if (dx === -1 && dy === 1) return 3;
  if (dx === -1 && dy === 0) return 4;
  if (dx === -1 && dy === -1) return 5;
  if (dx === 0 && dy === -1) return 6;
  return 7;
}

export function paso(estado: Estado, input: Input): Estado {
  if (estado.fase !== 'jugando') return estado;
  const tick = estado.tick + 1;
  const eventos: Evento[] = [];

  const vigilante = avanzarVigilante(estado, input, tick);
  const avance = avanzarObjetivo(estado, tick, eventos);
  let objetivo = avance.objetivo;
  let fase = avance.fase;

  const luz = calcularLuz(estado.mapa, vigilante.pos, vigilante.dir);
  const rng = rngDesdeEstado(estado.rngDeriva);

  // Deriva del objetivo.
  const visto = estaIluminado(luz, estado.mapa, objetivo.pos);
  const derivaObjetivo = avanzarDeriva(objetivo.deriva, visto);
  objetivo = { ...objetivo, deriva: derivaObjetivo.estado, visto };
  if (derivaObjetivo.transicion === 'aviso') eventos.push({ tipo: 'aviso', que: 'objetivo', id: 0 });
  if (derivaObjetivo.transicion === 'colapso') eventos.push({ tipo: 'colapso', que: 'objetivo', id: 0 });
  if (derivaObjetivo.transicion === 'deriva' && fase === 'jugando') {
    const destino = derivarObjetivo(estado.mapa, luz, objetivo.pos, vigilante.pos, estado.objetivo.deriva.ticksSinMirar, rng);
    if (!iguales(destino, objetivo.pos)) {
      eventos.push({ tipo: 'deriva', que: 'objetivo', id: 0, de: objetivo.pos, a: destino });
      objetivo = { ...objetivo, pos: destino, posAnterior: destino, tickPaso: tick, duracionPaso: 1, camino: [] };
    }
  }

  // Deriva de los faroles.
  const faroles: Farol[] = [];
  for (const farol of estado.faroles) {
    const mirado = estaIluminado(luz, estado.mapa, farol.pos);
    const { estado: deriva, transicion } = avanzarDeriva(farol.deriva, mirado);
    let pos = farol.pos;
    if (transicion === 'aviso') eventos.push({ tipo: 'aviso', que: 'farol', id: farol.id });
    if (transicion === 'colapso') eventos.push({ tipo: 'colapso', que: 'farol', id: farol.id });
    if (transicion === 'deriva') {
      const ocupadas = [...faroles.map((f) => f.pos), ...estado.faroles.slice(farol.id).map((f) => f.pos)];
      pos = derivarFarol(estado.mapa, luz, farol.pos, ocupadas, rng);
      if (!iguales(pos, farol.pos)) eventos.push({ tipo: 'deriva', que: 'farol', id: farol.id, de: farol.pos, a: pos });
    }
    faroles.push({ id: farol.id, pos, deriva });
  }

  // Alcance: el objetivo detenido en una parada, iluminado y al lado. Mientras camina no se lo alcanza:
  // hay que seguirlo hasta donde entra, sin perderlo de vista.
  if (fase === 'jugando' && visto && objetivo.esperando > 0 && distanciaPasos(vigilante.pos, objetivo.pos) <= DISTANCIA_ALCANCE) {
    fase = 'alcanzado';
    eventos.push({ tipo: 'alcanzado' });
  }

  return {
    ...estado,
    tick,
    fase,
    vigilante,
    objetivo,
    faroles,
    luz,
    eventos,
    rngDeriva: rng.estado(),
  };
}
