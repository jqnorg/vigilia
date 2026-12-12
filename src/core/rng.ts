/**
 * Único generador de números aleatorios del juego (regla 1).
 *
 * Es sfc32, un generador de 32 bits rápido y determinista. La semilla es un texto,
 * para que se pueda leer y copiar en un reporte de error. Toda partida se reproduce
 * entera desde su semilla.
 *
 * `bifurcar(etiqueta)` deriva un generador hijo independiente a partir de la semilla
 * raíz y la etiqueta, no del estado actual: así agregar una tirada en el generador de
 * la ciudad no cambia la rutina del objetivo. Los módulos de gen/ y sim/ tienen que
 * pedir siempre su propia rama y nunca compartir una.
 */

export interface EstadoRng {
  readonly semilla: string;
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
}

export interface Rng {
  /** La semilla textual de la que nació este generador. */
  readonly semilla: string;
  /** Un número en [0, 1). */
  siguiente(): number;
  /** Un entero en [min, max], ambos incluidos. */
  entero(min: number, max: number): number;
  /** Un número en [min, max). */
  real(min: number, max: number): number;
  /** Verdadero con la probabilidad dada (0.5 si no se indica). */
  moneda(probabilidad?: number): boolean;
  /** Un elemento de la lista. Falla si está vacía. */
  elegir<T>(lista: readonly T[]): T;
  /** Una copia mezclada de la lista (Fisher-Yates). No modifica la original. */
  mezclar<T>(lista: readonly T[]): T[];
  /** Un generador hijo independiente, determinado sólo por la semilla raíz y la etiqueta. */
  bifurcar(etiqueta: string): Rng;
  /** El estado completo, serializable, para guardar o rebobinar. */
  estado(): EstadoRng;
}

/** Hash de 128 bits de un texto (cyrb128), para sembrar sfc32. */
function hash128(texto: string): [number, number, number, number] {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < texto.length; i++) {
    const k = texto.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  return [(h1 ^ h2 ^ h3 ^ h4) >>> 0, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0];
}

class Sfc32 implements Rng {
  private a: number;
  private b: number;
  private c: number;
  private d: number;

  constructor(
    readonly semilla: string,
    estado: readonly [number, number, number, number],
  ) {
    [this.a, this.b, this.c, this.d] = estado;
  }

  static desdeSemilla(semilla: string): Sfc32 {
    const rng = new Sfc32(semilla, hash128(semilla));
    // Descartar las primeras salidas para separar semillas parecidas.
    for (let i = 0; i < 12; i++) rng.siguiente();
    return rng;
  }

  siguiente(): number {
    this.a >>>= 0;
    this.b >>>= 0;
    this.c >>>= 0;
    this.d >>>= 0;
    let t = (this.a + this.b) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = (this.c << 21) | (this.c >>> 11);
    this.d = (this.d + 1) | 0;
    t = (t + this.d) | 0;
    this.c = (this.c + t) | 0;
    return (t >>> 0) / 4294967296;
  }

  entero(min: number, max: number): number {
    if (!Number.isInteger(min) || !Number.isInteger(max)) {
      throw new RangeError(`entero(${min}, ${max}): los límites tienen que ser enteros`);
    }
    if (max < min) throw new RangeError(`entero(${min}, ${max}): max es menor que min`);
    return min + Math.floor(this.siguiente() * (max - min + 1));
  }

  real(min: number, max: number): number {
    return min + this.siguiente() * (max - min);
  }

  moneda(probabilidad = 0.5): boolean {
    return this.siguiente() < probabilidad;
  }

  elegir<T>(lista: readonly T[]): T {
    if (lista.length === 0) throw new RangeError('elegir(): la lista está vacía');
    return lista[this.entero(0, lista.length - 1)] as T;
  }

  mezclar<T>(lista: readonly T[]): T[] {
    const copia = lista.slice();
    for (let i = copia.length - 1; i > 0; i--) {
      const j = this.entero(0, i);
      const tmp = copia[i] as T;
      copia[i] = copia[j] as T;
      copia[j] = tmp;
    }
    return copia;
  }

  bifurcar(etiqueta: string): Rng {
    return Sfc32.desdeSemilla(`${this.semilla}/${etiqueta}`);
  }

  estado(): EstadoRng {
    return { semilla: this.semilla, a: this.a >>> 0, b: this.b >>> 0, c: this.c >>> 0, d: this.d >>> 0 };
  }
}

/** Crea el generador raíz de una partida a partir de su semilla textual. */
export function crearRng(semilla: string): Rng {
  if (semilla.length === 0) throw new RangeError('crearRng(): la semilla no puede estar vacía');
  return Sfc32.desdeSemilla(semilla);
}

/** Reconstruye un generador exactamente donde estaba, a partir de un estado guardado. */
export function rngDesdeEstado(estado: EstadoRng): Rng {
  return new Sfc32(estado.semilla, [estado.a, estado.b, estado.c, estado.d]);
}

/**
 * Genera una semilla nueva legible a partir de una fuente de entropía que le pasa la
 * plataforma (por ejemplo la hora). Es la única puerta por la que entra lo no
 * reproducible, y queda registrada en la semilla misma.
 */
export function semillaDesdeEntropia(entropia: number): string {
  const alfabeto = 'abcdefghjkmnpqrstuvwxyz23456789';
  const rng = Sfc32.desdeSemilla(`entropia:${entropia}`);
  let semilla = '';
  for (let i = 0; i < 8; i++) semilla += alfabeto[rng.entero(0, alfabeto.length - 1)];
  return semilla;
}
