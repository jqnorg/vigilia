/** Los números de la simulación, todos juntos para poder afinarlos. */

/** Ticks por segundo de la simulación. El render interpola entre ticks. */
export const TICKS_POR_SEGUNDO = 10;

/**
 * Ticks que tarda un paso recto y uno diagonal, por quien camina.
 * Van a la misma velocidad a propósito: al objetivo no se lo alcanza corriendo, sino
 * cuando se detiene en una parada, y sin haberlo perdido de vista en el camino.
 */
export const CADENCIA = {
  vigilante: { recto: 2, diagonal: 3 },
  objetivo: { recto: 2, diagonal: 3 },
} as const;

/** El cono de luz: alcance en celdas y medio ángulo en radianes. */
export const CONO = {
  alcance: 9,
  medioAngulo: (40 * Math.PI) / 180,
  /** Alrededor del vigilante siempre se ve, mire a donde mire. */
  halo: 1,
} as const;

/** La deriva de lo que no se mira. */
export const DERIVA = {
  /** Ticks sin ser mirado antes de que empiece el aviso (temblor). */
  ticksAviso: 12,
  /** Ticks que dura el aviso antes de que la deriva ocurra. */
  ticksTemblor: 10,
  /** Hasta cuántos pasos puede saltar el objetivo cuando deriva. */
  saltoMaximoObjetivo: 6,
  /** Hasta cuántas celdas puede moverse un farol cuando deriva. */
  saltoMaximoFarol: 10,
} as const;

/** El vigilante alcanza al objetivo si lo tiene iluminado, detenido en una parada, a esta distancia o menos. */
export const DISTANCIA_ALCANCE = 1;

/** Dónde empieza el vigilante respecto del objetivo, en pasos de camino. */
export const DISTANCIA_INICIAL = { min: 6, max: 10 } as const;

/** Cuántos ticks de historia se guardan para rebobinar (10 segundos). */
export const TICKS_DE_HISTORIA = 100;
