/**
 * Las dos tipografías de época del juego. Ninguna de sistema.
 * Los archivos viven en public/fuentes/ y sus licencias en docs/licencias.md.
 */

export const TIPOGRAFIAS = {
  /** Máquina de escribir: pruebas, diarios, libreta, textos de interfaz. */
  maquina: 'Special Elite',
  // cartel: pendiente de elección del autor.
} as const;

/** Espera a que las tipografías declaradas en el CSS estén cargadas antes de dibujar texto. */
export async function cargarTipografias(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  await Promise.all(Object.values(TIPOGRAFIAS).map((familia) => document.fonts.load(`16px "${familia}"`)));
}
