/** Tipos compartidos por toda la simulación. Nada de acá conoce a Phaser ni al DOM. */

export interface Vec {
  readonly x: number;
  readonly y: number;
}

/**
 * Las ocho direcciones, en sentido horario desde el este (la y crece hacia abajo).
 * 0 E, 1 SE, 2 S, 3 SO, 4 O, 5 NO, 6 N, 7 NE.
 */
export type Dir8 = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const DIRECCIONES: readonly Vec[] = [
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: 0 },
  { x: -1, y: -1 },
  { x: 0, y: -1 },
  { x: 1, y: -1 },
];

export function esDiagonal(dir: Dir8): boolean {
  return dir % 2 === 1;
}

export function vec(x: number, y: number): Vec {
  return { x, y };
}

export function sumar(a: Vec, b: Vec): Vec {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function mover(pos: Vec, dir: Dir8): Vec {
  return sumar(pos, DIRECCIONES[dir] as Vec);
}

export function iguales(a: Vec, b: Vec): boolean {
  return a.x === b.x && a.y === b.y;
}

/** Distancia de Chebyshev: cantidad de pasos en ocho direcciones. */
export function distanciaPasos(a: Vec, b: Vec): number {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

/** La dirección más cercana al vector dado. (0, 0) devuelve el este. */
export function dirDesdeVector(dx: number, dy: number): Dir8 {
  if (dx === 0 && dy === 0) return 0;
  const angulo = Math.atan2(dy, dx); // [-π, π], 0 = este, crece en sentido horario porque la y baja
  const sector = Math.round(angulo / (Math.PI / 4));
  return (((sector % 8) + 8) % 8) as Dir8;
}

/** Índice lineal de una celda en una grilla de `ancho` columnas. */
export function indice(x: number, y: number, ancho: number): number {
  return y * ancho + x;
}
