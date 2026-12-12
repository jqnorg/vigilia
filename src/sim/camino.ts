/**
 * Búsqueda de caminos en ocho direcciones con la regla de movimiento del juego
 * (sin cortar esquinas) y los costos de la cadencia. Es A* con un montón binario.
 * Determinista: ante empate gana el que entró primero.
 */

import { indice, iguales, mover, type Dir8, type Vec } from '@/core/tipos';
import { puedeMoverse, type Mapa } from '@/gen/ciudad';

const COSTO_RECTO = 2;
const COSTO_DIAGONAL = 3;

interface Nodo {
  readonly i: number;
  readonly f: number;
  readonly orden: number;
}

class Monton {
  private readonly items: Nodo[] = [];

  get tamano(): number {
    return this.items.length;
  }

  private menor(a: Nodo, b: Nodo): boolean {
    return a.f < b.f || (a.f === b.f && a.orden < b.orden);
  }

  agregar(n: Nodo): void {
    const items = this.items;
    items.push(n);
    let k = items.length - 1;
    while (k > 0) {
      const padre = (k - 1) >> 1;
      if (!this.menor(items[k] as Nodo, items[padre] as Nodo)) break;
      [items[k], items[padre]] = [items[padre] as Nodo, items[k] as Nodo];
      k = padre;
    }
  }

  sacar(): Nodo {
    const items = this.items;
    const tope = items[0] as Nodo;
    const ultimo = items.pop() as Nodo;
    if (items.length > 0) {
      items[0] = ultimo;
      let k = 0;
      for (;;) {
        const izq = 2 * k + 1;
        const der = izq + 1;
        let m = k;
        if (izq < items.length && this.menor(items[izq] as Nodo, items[m] as Nodo)) m = izq;
        if (der < items.length && this.menor(items[der] as Nodo, items[m] as Nodo)) m = der;
        if (m === k) break;
        [items[k], items[m]] = [items[m] as Nodo, items[k] as Nodo];
        k = m;
      }
    }
    return tope;
  }
}

/** Heurística octil con los mismos costos: admisible y consistente. */
function heuristica(a: Vec, b: Vec): number {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  return COSTO_RECTO * Math.max(dx, dy) + (COSTO_DIAGONAL - COSTO_RECTO) * Math.min(dx, dy);
}

/**
 * El camino de `desde` a `hasta` como lista de celdas, sin incluir el origen.
 * Devuelve null si no hay camino. Un origen igual al destino devuelve [].
 */
export function buscarCamino(mapa: Mapa, desde: Vec, hasta: Vec): Vec[] | null {
  if (iguales(desde, hasta)) return [];
  const n = mapa.ancho * mapa.alto;
  const costo = new Float64Array(n).fill(Infinity);
  const anterior = new Int32Array(n).fill(-1);
  const cerrado = new Uint8Array(n);
  const abierto = new Monton();
  let orden = 0;

  const iOrigen = indice(desde.x, desde.y, mapa.ancho);
  const iDestino = indice(hasta.x, hasta.y, mapa.ancho);
  costo[iOrigen] = 0;
  abierto.agregar({ i: iOrigen, f: heuristica(desde, hasta), orden: orden++ });

  while (abierto.tamano > 0) {
    const { i } = abierto.sacar();
    if (cerrado[i]) continue;
    cerrado[i] = 1;
    if (i === iDestino) break;
    const actual: Vec = { x: i % mapa.ancho, y: Math.floor(i / mapa.ancho) };
    for (let d = 0; d < 8; d++) {
      const dir = d as Dir8;
      if (!puedeMoverse(mapa, actual, dir)) continue;
      const vecino = mover(actual, dir);
      const j = indice(vecino.x, vecino.y, mapa.ancho);
      if (cerrado[j]) continue;
      const g = (costo[i] as number) + (d % 2 === 1 ? COSTO_DIAGONAL : COSTO_RECTO);
      if (g >= (costo[j] as number)) continue;
      costo[j] = g;
      anterior[j] = i;
      abierto.agregar({ i: j, f: g + heuristica(vecino, hasta), orden: orden++ });
    }
  }

  if (!cerrado[iDestino]) return null;
  const camino: Vec[] = [];
  for (let i = iDestino; i !== iOrigen; i = anterior[i] as number) {
    camino.push({ x: i % mapa.ancho, y: Math.floor(i / mapa.ancho) });
  }
  return camino.reverse();
}

/**
 * Las celdas a las que se llega desde `origen` en hasta `pasos` movimientos (sin contar el origen),
 * con la distancia en pasos de cada una. Sirve para la deriva y para elegir dónde empieza el vigilante.
 */
export function alcanceEnPasos(mapa: Mapa, origen: Vec, pasos: number): Map<number, number> {
  const distancia = new Map<number, number>();
  distancia.set(indice(origen.x, origen.y, mapa.ancho), 0);
  let frontera: Vec[] = [origen];
  for (let paso = 1; paso <= pasos && frontera.length > 0; paso++) {
    const siguiente: Vec[] = [];
    for (const actual of frontera) {
      for (let d = 0; d < 8; d++) {
        if (!puedeMoverse(mapa, actual, d as Dir8)) continue;
        const vecino = mover(actual, d as Dir8);
        const j = indice(vecino.x, vecino.y, mapa.ancho);
        if (distancia.has(j)) continue;
        distancia.set(j, paso);
        siguiente.push(vecino);
      }
    }
    frontera = siguiente;
  }
  distancia.delete(indice(origen.x, origen.y, mapa.ancho));
  return distancia;
}
