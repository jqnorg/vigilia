/**
 * La paleta cerrada del juego: cinco colores y nada más.
 * No se usan colores fuera de este archivo (ver "Dirección de arte" en CLAUDE.md).
 *
 * VALORES PROVISORIOS: los fija el autor. Los de acá son un punto de partida.
 */

export const PALETA = {
  /** Fondo, paredes, todo lo que no está iluminado. */
  negro: 0x07060a,
  /** Faroles de sodio, el cono de luz, lo que está fijo. */
  naranjaSodio: 0xf0962a,
  /** Neones, carteles, la deriva. */
  verdeNeon: 0x4df28a,
  /** Niebla, texto, papel. */
  cremaNiebla: 0xe8dcc4,
  /** Reservado al golpe. No se usa en ninguna otra pantalla. */
  rojoGolpe: 0xc1121f,
} as const;

export type NombreColor = keyof typeof PALETA;

/** El mismo color como cadena CSS, para los pocos lugares que la piden (fondo del canvas, texto). */
export function colorCss(nombre: NombreColor): string {
  return `#${PALETA[nombre].toString(16).padStart(6, '0')}`;
}
