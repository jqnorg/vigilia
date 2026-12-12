/** El gancho que usan las pruebas de Playwright para leer el juego. Sólo existe en desarrollo. */

export function exponerParaPruebas(gancho: GanchoVigilia): void {
  if (import.meta.env.DEV) window.__vigilia = gancho;
}
