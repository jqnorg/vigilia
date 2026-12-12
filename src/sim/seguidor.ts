/**
 * Un jugador automático, torpe a propósito: camina hacia donde está (o cree que está) el objetivo
 * por el camino más corto. Sirve para las pruebas y para `npm run seeds`, no para el juego.
 */

import { dirDesdeVector } from '@/core/tipos';
import { buscarCamino } from '@/sim/camino';
import type { Estado } from '@/sim/estado';
import type { Input } from '@/sim/tick';

export function inputDelSeguidor(estado: Estado): Input {
  const { vigilante, objetivo, mapa } = estado;
  const camino = buscarCamino(mapa, vigilante.pos, objetivo.pos);
  if (camino === null || camino.length === 0) {
    // Al lado o sin camino: sólo mira hacia el objetivo.
    return { dir: dirDesdeVector(objetivo.pos.x - vigilante.pos.x, objetivo.pos.y - vigilante.pos.y) };
  }
  const siguiente = camino[0]!;
  return { dir: dirDesdeVector(siguiente.x - vigilante.pos.x, siguiente.y - vigilante.pos.y) };
}
