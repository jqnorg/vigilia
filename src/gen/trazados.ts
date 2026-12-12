/**
 * Los trazados de la ciudad: cómo se dibujan las calles.
 * Cada uno razona en cuadras (ver core/escala.ts) y escribe una máscara en celdas finas
 * (1 = calle, 0 = manzana); el resto (puertas, esquinas, faroles, limpieza) lo hace
 * `ciudad.ts` igual para todos.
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

/** Una máscara en celdas finas, que se dibuja con coordenadas en cuadras. */
class Mascara {
  readonly celdas: Uint8Array;
  readonly anchoFino: number;
  readonly altoFino: number;

  constructor(
    /** Tamaño en cuadras. */
    readonly ancho: number,
    readonly alto: number,
    readonly escala: number,
  ) {
    this.anchoFino = ancho * escala;
    this.altoFino = alto * escala;
    this.celdas = new Uint8Array(this.anchoFino * this.altoFino).fill(MANZANA);
  }

  adentro(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.ancho && y < this.alto;
  }

  calleFina(fx: number, fy: number): void {
    if (fx < 0 || fy < 0 || fx >= this.anchoFino || fy >= this.altoFino) return;
    this.celdas[indice(fx, fy, this.anchoFino)] = CALLE;
  }

  /** Marca como calle una cuadra entera. */
  calle(x: number, y: number): void {
    if (!this.adentro(x, y)) return;
    for (let j = 0; j < this.escala; j++) {
      for (let i = 0; i < this.escala; i++) this.calleFina(x * this.escala + i, y * this.escala + j);
    }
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

  /** ¿La cuadra (x, y) es toda de este valor? Se mira su celda fina central. */
  es(x: number, y: number, valor: number): boolean {
    if (!this.adentro(x, y)) return false;
    const centro = Math.floor(this.escala / 2);
    return this.celdas[indice(x * this.escala + centro, y * this.escala + centro, this.anchoFino)] === valor;
  }

  /**
   * Corta en chaflán las cuatro esquinas de la manzana que ocupa las cuadras [x0, x1] × [y0, y1]:
   * un triángulo a 45 grados de `lado` cuadras de cateto en cada esquina.
   */
  chaflan(x0: number, y0: number, x1: number, y1: number, lado: number): void {
    const e = this.escala;
    const corte = Math.round(lado * e);
    const fx0 = x0 * e;
    const fy0 = y0 * e;
    const fx1 = (x1 + 1) * e - 1;
    const fy1 = (y1 + 1) * e - 1;
    for (let d = 0; d < corte; d++) {
      for (let k = 0; k < corte - d; k++) {
        this.calleFina(fx0 + k, fy0 + d);
        this.calleFina(fx1 - k, fy0 + d);
        this.calleFina(fx0 + k, fy1 - d);
        this.calleFina(fx1 - k, fy1 - d);
      }
    }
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

/** Cuadrícula regular: manzanas cuadradas iguales y calles de dos cuadras. */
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
  // Chaflanes: cada esquina de manzana se corta a 45 grados, y queda un octógono.
  for (const cx of columnas) {
    for (const fy of filas) {
      const x0 = cx + anchoCalle;
      const y0 = fy + anchoCalle;
      const x1 = x0 + lado - 1;
      const y1 = y0 + lado - 1;
      if (x1 >= mascara.ancho || y1 >= mascara.alto) continue;
      mascara.chaflan(x0, y0, x1, y1, 1.4);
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
  const cx = mascara.ancho / 2;
  const cy = mascara.alto / 2;
  // Dos diagonales que se cruzan en el centro, de unas tres cuadras de ancho.
  // Se calculan celda por celda en la grilla fina, para que el borde quede a 45 grados.
  const medioAncho = 1.3;
  const e = mascara.escala;
  for (let fy = 0; fy < mascara.altoFino; fy++) {
    for (let fx = 0; fx < mascara.anchoFino; fx++) {
      const dx = (fx + 0.5) / e - cx;
      const dy = (fy + 0.5) / e - cy;
      const d1 = Math.abs(dx - dy) / Math.SQRT2;
      const d2 = Math.abs(dx + dy) / Math.SQRT2;
      if (d1 <= medioAncho || d2 <= medioAncho) mascara.calleFina(fx, fy);
    }
  }
  // La plaza central, donde se cruzan.
  const plaza = rng.entero(6, 8);
  mascara.rectangulo(Math.floor(cx) - Math.floor(plaza / 2), Math.floor(cy) - Math.floor(plaza / 2), plaza, plaza);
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

/** Dibuja el trazado. `ancho` y `alto` van en cuadras; la máscara sale en celdas finas. */
export function construirTrazado(trazado: Trazado, rng: Rng, ancho: number, alto: number, escala: number): Uint8Array {
  const mascara = new Mascara(ancho, alto, escala);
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
