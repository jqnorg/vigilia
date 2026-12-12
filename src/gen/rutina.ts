/**
 * La rutina del objetivo para una noche: sale de su casa, pasa por varias paradas
 * (un café, una milonga...) y vuelve a casa. Cuando entra a su casa, se escapó.
 * Los caminos entre paradas los calcula la simulación; acá sólo se elige a dónde y cuánto.
 */

import type { Rng } from '@/core/rng';
import { ESCALA } from '@/core/escala';
import { distanciaPasos } from '@/core/tipos';
import type { Mapa, Puerta } from '@/gen/ciudad';

export interface Parada {
  /** Id de la puerta en el mapa. */
  readonly puerta: number;
  /** Ticks que se queda adentro antes de seguir. */
  readonly espera: number;
}

export interface Rutina {
  /** Id de la puerta de la casa, de donde sale y a donde vuelve. */
  readonly casa: number;
  /** Las paradas en orden. La última es siempre la casa, con espera cero. */
  readonly paradas: readonly Parada[];
}

const PARADAS_MIN = 3;
const PARADAS_MAX = 5;
/** La primera parada queda lejos de la casa, para que la persecución tenga algún recorrido. En cuadras. */
const PRIMERA_PARADA_LEJOS = 10;
/** Lo que se queda adentro de cada parada, en ticks: de uno a dos segundos. */
const ESPERA_MIN = 10 * ESCALA;
const ESPERA_MAX = 20 * ESCALA;

export function generarRutina(rng: Rng, mapa: Mapa): Rutina {
  const casa = mapa.puertas.find((p) => p.tipo === 'casa') as Puerta;
  const otras = mapa.puertas.filter((p) => p.tipo !== 'casa');
  if (otras.length === 0) throw new Error('rutina: no hay puertas adonde ir');

  const cantidad = Math.min(rng.entero(PARADAS_MIN, PARADAS_MAX), otras.length);
  const paradas: Parada[] = [];
  let anterior = casa.id;
  for (let k = 0; k < cantidad; k++) {
    let candidatas = otras.filter((p) => p.id !== anterior);
    if (k === 0) {
      const lejos = candidatas.filter((p) => distanciaPasos(p.pos, casa.pos) >= PRIMERA_PARADA_LEJOS * mapa.escala);
      if (lejos.length > 0) candidatas = lejos;
    }
    const puerta = rng.elegir(candidatas);
    paradas.push({ puerta: puerta.id, espera: rng.entero(ESPERA_MIN, ESPERA_MAX) });
    anterior = puerta.id;
  }
  paradas.push({ puerta: casa.id, espera: 0 });
  return { casa: casa.id, paradas };
}
