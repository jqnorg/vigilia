/**
 * Los trazados de la ciudad: cómo se dibujan las calles sobre la grilla.
 * Cada uno devuelve una máscara (1 = calle, 0 = manzana); el resto (puertas, esquinas,
 * faroles, limpieza) lo hace `ciudad.ts` igual para todos.
 *
 * - damero: manzanas iguales en cuadrícula, con las esquinas cortadas en chaflán (Barcelona).
 * - diagonales: cuadrícula más dos avenidas diagonales que se cruzan en una plaza (La Plata).
 * - irregular: calles que no se alinean de una cuadra a la otra, pasajes, avenidas y
 *   manzanas dobles (Montevideo, Buenos Aires).
 */

import type { Rng } from '@/core/rng';
import { indice } from '@/core/tipos';

export const TRAZADOS = ['damero', 'diagonales', 'irregular'] as const;
export type Trazado = (typeof TRAZADOS)[number];

export const CALLE = 1;
export const MANZANA = 0;

class Mascara {
  readonly celdas: Uint8Array;

  constructor(
    readonly ancho: number,
    readonly alto: number,
  ) {
    this.celdas = new Uint8Array(ancho * alto).fill(MANZANA);
  }

  adentro(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.ancho && y < this.alto;
  }

  calle(x: number, y: number): void {
    if (this.adentro(x, y)) this.celdas[indice(x, y, this.ancho)] = CALLE;
  }

  rectangulo(x0: number, y0: number, ancho: number, alto: number): void {
    for (let y = y0; y < y0 + alto; y++) for (let x = x0; x < x0 + ancho; x++) this.calle(x, y);
  }

  franjaHorizontal(y0: number, alto: number): void {
    this.rectangulo(0, y0, this.ancho, alto);
  }

  franjaVertical(x0: number, ancho: number): void {
    this.rectangulo(x0, 0, ancho, this.alto);
  }

  es(x: number, y: number, valor: number): boolean {
    return this.adentro(x, y) && this.celdas[indice(x, y, this.ancho)] === valor;
  }
}

/** Reparte un largo en [calle, manzana, calle, ..., calle]; devuelve dónde empieza cada calle y su ancho. */
function repartir(
  rng: Rng,
  largo: number,
  manzana: { min: number; max: number },
  anchoCalle: () => number,
  desde = 0,
): Array<{ inicio: number; ancho: number }> {
  const calles: Array<{ inicio: number; ancho: number }> = [];
  let cursor = desde;
  let ancho = anchoCalle();
  calles.push({ inicio: cursor, ancho });
  cursor += ancho;
  for (;;) {
    ancho = anchoCalle();
    const restante = largo - cursor - ancho;
    if (restante < manzana.min) break;
    let tamano = rng.entero(manzana.min, Math.min(manzana.max, restante));
    // Si lo que sobra no alcanza para otra manzana, la última se estira hasta el borde.
    if (restante - tamano - ancho < manzana.min) tamano = restante;
    cursor += tamano;
    calles.push({ inicio: cursor, ancho });
    cursor += ancho;
  }
  return calles;
}

/** Cuadrícula regular: manzanas cuadradas iguales y calles de dos celdas. */
function cuadricula(mascara: Mascara, lado: number, anchoCalle: number): { columnas: number[]; filas: number[] } {
  const columnas: number[] = [];
  const filas: number[] = [];
  for (let x = 0; x < mascara.ancho; x += lado + anchoCalle) {
    mascara.franjaVertical(x, anchoCalle);
    columnas.push(x);
  }
  for (let y = 0; y < mascara.alto; y += lado + anchoCalle) {
    mascara.franjaHorizontal(y, anchoCalle);
    filas.push(y);
  }
  return { columnas, filas };
}

function damero(rng: Rng, mascara: Mascara): void {
  const lado = rng.entero(7, 9);
  const anchoCalle = 2;
  const { columnas, filas } = cuadricula(mascara, lado, anchoCalle);
  // Chaflanes: cada esquina de manzana pierde una celda, y queda un octógono.
  for (const cx of columnas) {
    for (const fy of filas) {
      const x0 = cx + anchoCalle;
      const y0 = fy + anchoCalle;
      const x1 = x0 + lado - 1;
      const y1 = y0 + lado - 1;
      if (x1 >= mascara.ancho || y1 >= mascara.alto) continue;
      mascara.calle(x0, y0);
      mascara.calle(x1, y0);
      mascara.calle(x0, y1);
      mascara.calle(x1, y1);
    }
  }
  // A veces, una avenida ancha que corta el damero.
  if (rng.moneda(0.5)) {
    const vertical = rng.moneda();
    const lista = vertical ? columnas : filas;
    const elegida = lista[rng.entero(1, Math.max(1, lista.length - 2))] as number;
    if (vertical) mascara.franjaVertical(elegida - 1, anchoCalle + 2);
    else mascara.franjaHorizontal(elegida - 1, anchoCalle + 2);
  }
}

function diagonales(rng: Rng, mascara: Mascara): void {
  const lado = rng.entero(6, 8);
  const anchoCalle = 2;
  cuadricula(mascara, lado, anchoCalle);
  const cx = Math.floor(mascara.ancho / 2);
  const cy = Math.floor(mascara.alto / 2);
  // Dos diagonales que se cruzan en el centro, de unas tres celdas de ancho.
  const medioAncho = 1.3;
  for (let y = 0; y < mascara.alto; y++) {
    for (let x = 0; x < mascara.ancho; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d1 = Math.abs(dx - dy) / Math.SQRT2;
      const d2 = Math.abs(dx + dy) / Math.SQRT2;
      if (d1 <= medioAncho || d2 <= medioAncho) mascara.calle(x, y);
    }
  }
  // La plaza central, donde se cruzan.
  const plaza = rng.entero(6, 8);
  mascara.rectangulo(cx - Math.floor(plaza / 2), cy - Math.floor(plaza / 2), plaza, plaza);
}

function irregular(rng: Rng, mascara: Mascara): void {
  const anchoDeCalle = (): number => {
    const r = rng.siguiente();
    if (r < 0.15) return 1; // pasaje
    if (r < 0.3) return 3; // avenida
    return 2;
  };
  const franjas = repartir(rng, mascara.alto, { min: 5, max: 9 }, anchoDeCalle, rng.entero(0, 2));
  for (const f of franjas) mascara.franjaHorizontal(f.inicio, f.ancho);

  // En cada cuadra, las calles verticales se reparten por separado: no se alinean con las de al lado.
  for (let k = 0; k < franjas.length; k++) {
    const f = franjas[k] as { inicio: number; ancho: number };
    const siguiente = franjas[k + 1];
    const y0 = f.inicio + f.ancho;
    const y1 = siguiente ? siguiente.inicio : mascara.alto;
    if (y1 <= y0) continue;
    const verticales = repartir(rng, mascara.ancho, { min: 5, max: 12 }, anchoDeCalle, rng.entero(0, 2));
    for (let i = 0; i < verticales.length; i++) {
      const v = verticales[i] as { inicio: number; ancho: number };
      // Algunas calles faltan, y quedan manzanas dobles.
      if (i > 0 && i < verticales.length - 1 && rng.moneda(0.2)) continue;
      mascara.rectangulo(v.inicio, y0, v.ancho, y1 - y0);
    }
  }

  // Pasajes sin salida que entran en las manzanas.
  const cantidad = rng.entero(2, 5);
  for (let k = 0; k < cantidad; k++) {
    const x = rng.entero(2, mascara.ancho - 3);
    const y = rng.entero(2, mascara.alto - 3);
    if (!mascara.es(x, y, MANZANA)) continue;
    // Hacia la calle más cercana en una de las cuatro direcciones, y de ahí para adentro.
    const direcciones = rng.mezclar([
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const);
    for (const [dx, dy] of direcciones) {
      let largo = 0;
      let px = x;
      let py = y;
      while (mascara.es(px, py, MANZANA) && largo < 6) {
        px += dx;
        py += dy;
        largo++;
      }
      if (!mascara.es(px, py, CALLE) || largo < 2) continue;
      for (let i = 0; i < largo; i++) mascara.calle(x + dx * i, y + dy * i);
      break;
    }
  }
}

export function construirTrazado(trazado: Trazado, rng: Rng, ancho: number, alto: number): Uint8Array {
  const mascara = new Mascara(ancho, alto);
  switch (trazado) {
    case 'damero':
      damero(rng, mascara);
      break;
    case 'diagonales':
      diagonales(rng, mascara);
      break;
    case 'irregular':
      irregular(rng, mascara);
      break;
  }
  return mascara.celdas;
}
