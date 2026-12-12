/**
 * Lo que el juego necesita del entorno para arrancar: la semilla y la entropía.
 * Hoy es la web (URL y reloj); mañana puede ser un argumento de línea de comandos en Steam.
 */

import { semillaDesdeEntropia } from '@/core/rng';

const PARAMETRO_SEMILLA = 'semilla';

/** La semilla pedida en la URL (`?semilla=...`) o una nueva si no hay ninguna. */
export function semillaInicial(): string {
  const pedida = new URLSearchParams(window.location.search).get(PARAMETRO_SEMILLA);
  if (pedida && pedida.length > 0) return pedida;
  return semillaDesdeEntropia(Date.now());
}

/** Una semilla nueva, legible, a partir del reloj. */
export function semillaNueva(): string {
  return semillaDesdeEntropia(Date.now());
}

/** La URL que reproduce la partida con esta semilla, para copiar en un reporte. */
export function urlDeSemilla(semilla: string): string {
  const url = new URL(window.location.href);
  url.searchParams.set(PARAMETRO_SEMILLA, semilla);
  return url.toString();
}
