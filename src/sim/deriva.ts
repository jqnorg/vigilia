/**
 * Lo que no se mira deriva, pero nunca sin aviso (regla 5): primero tiembla, después cambia.
 * Si el cono lo vuelve a tocar mientras tiembla, colapsa y se queda como estaba.
 *
 * `avanzarDeriva` es la máquina de estados común a todo lo que deriva. Qué cambia cuando
 * deriva lo decide cada cosa (el objetivo salta de lugar, el farol cambia de esquina).
 */

import type { Rng } from '@/core/rng';
import { distanciaPasos, iguales, indice, type Vec } from '@/core/tipos';
import type { Mapa } from '@/gen/ciudad';
import { alcanceEnPasos } from '@/sim/camino';
import { DERIVA } from '@/sim/constantes';
import type { EstadoDeriva } from '@/sim/estado';

export type Transicion = 'nada' | 'aviso' | 'colapso' | 'deriva';

export function avanzarDeriva(d: EstadoDeriva, mirado: boolean): { estado: EstadoDeriva; transicion: Transicion } {
  if (mirado) {
    const colapso = d.fase === 'temblando';
    return {
      estado: { fase: 'estable', ticksSinMirar: 0, ticksTemblando: 0 },
      transicion: colapso ? 'colapso' : 'nada',
    };
  }
  const ticksSinMirar = d.ticksSinMirar + 1;
  if (d.fase === 'estable') {
    if (ticksSinMirar >= DERIVA.ticksAviso) {
      return { estado: { fase: 'temblando', ticksSinMirar, ticksTemblando: 0 }, transicion: 'aviso' };
    }
    return { estado: { ...d, ticksSinMirar }, transicion: 'nada' };
  }
  const ticksTemblando = d.ticksTemblando + 1;
  if (ticksTemblando >= DERIVA.ticksTemblor) {
    // Derivó: vuelve a estable y empieza a contar de nuevo, para que pueda volver a derivar.
    return { estado: { fase: 'estable', ticksSinMirar: 0, ticksTemblando: 0 }, transicion: 'deriva' };
  }
  return { estado: { ...d, ticksSinMirar, ticksTemblando }, transicion: 'nada' };
}

/**
 * A dónde salta el objetivo: una celda a la que podría haber llegado caminando mientras nadie
 * lo miraba, fuera del cono y no pegada al vigilante. Si no hay ninguna, se queda donde está.
 */
export function derivarObjetivo(mapa: Mapa, luz: Uint8Array, pos: Vec, vigilante: Vec, ticksSinMirar: number, rng: Rng): Vec {
  const pasos = Math.min(DERIVA.saltoMaximoObjetivo, 2 + Math.floor(ticksSinMirar / 4));
  const candidatas: Vec[] = [];
  for (const [i] of alcanceEnPasos(mapa, pos, pasos)) {
    if ((luz[i] as number) > 0) continue;
    const celda = { x: i % mapa.ancho, y: Math.floor(i / mapa.ancho) };
    if (distanciaPasos(celda, vigilante) <= 1) continue;
    candidatas.push(celda);
  }
  if (candidatas.length === 0) return pos;
  return rng.elegir(candidatas);
}

/** Dos faroles nunca quedan a menos de esta distancia: en una misma bocacalle hay uno solo. */
const SEPARACION_ENTRE_FAROLES = 3;

/** A qué esquina se muda un farol: una libre, lejos de los demás faroles, no iluminada y no muy lejos. */
export function derivarFarol(mapa: Mapa, luz: Uint8Array, pos: Vec, ocupadas: readonly Vec[], rng: Rng): Vec {
  const candidatas = mapa.esquinas.filter((e) => {
    const i = indice(e.x, e.y, mapa.ancho);
    if ((luz[i] as number) > 0) return false;
    if (distanciaPasos(e, pos) > DERIVA.saltoMaximoFarol) return false;
    return ocupadas.every((o) => iguales(o, pos) || distanciaPasos(o, e) >= SEPARACION_ENTRE_FAROLES);
  });
  if (candidatas.length === 0) return pos;
  return rng.elegir(candidatas);
}
