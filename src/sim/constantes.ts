/**
 * Los números de la simulación, todos juntos para poder afinarlos.
 * Se escriben en cuadras y en décimas de segundo, y se pasan a celdas y ticks con ESCALA:
 * así cambiar la resolución de la grilla no cambia cómo se juega.
 */

import { ESCALA } from '@/core/escala';

/** Ticks por segundo. Con ESCALA celdas por cuadra, hacen falta ESCALA veces más ticks. */
export const TICKS_POR_SEGUNDO = 10 * ESCALA;

/** Pasa décimas de segundo a ticks. */
function decimas(n: number): number {
  return Math.round((n * TICKS_POR_SEGUNDO) / 10);
}

/** Pasa cuadras a celdas. */
function cuadras(n: number): number {
  return Math.round(n * ESCALA);
}

/**
 * Ticks que tarda un paso de una celda, recto y en diagonal, por quien camina.
 * Van a la misma velocidad a propósito: al objetivo no se lo alcanza corriendo, sino
 * cuando se detiene en una parada, y sin haberlo perdido de vista en el camino.
 * A 30 ticks por segundo, dos ticks por celda son cinco cuadras por segundo.
 */
export const CADENCIA = {
  vigilante: { recto: 2, diagonal: 3 },
  objetivo: { recto: 2, diagonal: 3 },
} as const;

/** El cono de luz: alcance en celdas y medio ángulo en radianes. */
export const CONO = {
  alcance: cuadras(9),
  medioAngulo: (40 * Math.PI) / 180,
  /** Alrededor del vigilante siempre se ve, mire a donde mire. */
  halo: cuadras(0.7),
} as const;

/** La deriva de lo que no se mira. */
export const DERIVA = {
  /** Ticks sin ser mirado antes de que empiece el aviso (temblor). */
  ticksAviso: decimas(12),
  /** Ticks que dura el aviso antes de que la deriva ocurra. */
  ticksTemblor: decimas(10),
  /** Hasta cuántas celdas puede saltar el objetivo cuando deriva. */
  saltoMaximoObjetivo: cuadras(6),
  /** Hasta cuántas celdas puede moverse un farol cuando deriva. */
  saltoMaximoFarol: cuadras(10),
  /** Dos faroles nunca quedan más cerca que esto: en una misma bocacalle hay uno solo. */
  separacionFaroles: cuadras(3),
} as const;

/** El vigilante alcanza al objetivo si lo tiene iluminado, detenido en una parada, a esta distancia o menos. */
export const DISTANCIA_ALCANCE = cuadras(1);

/** Dónde empieza el vigilante respecto del objetivo, en pasos de camino. */
export const DISTANCIA_INICIAL = { min: cuadras(6), max: cuadras(10) } as const;

/** Cuántos ticks de historia se guardan para rebobinar (10 segundos). */
export const TICKS_DE_HISTORIA = decimas(100);

/** Los mismos conversores, para quien necesite escalar un número propio. */
export const ESCALAR = { decimas, cuadras } as const;
