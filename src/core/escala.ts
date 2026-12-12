/**
 * Cuántas celdas de la grilla de movimiento entran en una "cuadra", la unidad con la que
 * se piensa la ciudad (una calle angosta mide dos cuadras de ancho, el cono llega a nueve).
 *
 * Los generadores razonan en cuadras y dibujan en celdas; la simulación se mueve de a una celda.
 * Subir este número da un movimiento más fino sin cambiar las proporciones del juego.
 */
export const ESCALA = 3;
