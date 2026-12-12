/**
 * Lo que el juego necesita saber de la pantalla y de las preferencias de accesibilidad.
 * El escalado del canvas lo maneja Phaser; acá vive lo que no es del motor.
 */

export class Pantalla {
  private reducido: boolean;

  constructor() {
    const pedido = new URLSearchParams(window.location.search).get('reducido');
    const sistema = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.reducido = pedido !== null ? pedido !== '0' : sistema;
  }

  /** Modo de movimiento reducido: sin temblores ni grano en movimiento; la deriva se anuncia con contornos. */
  get movimientoReducido(): boolean {
    return this.reducido;
  }

  alternarMovimientoReducido(): boolean {
    this.reducido = !this.reducido;
    return this.reducido;
  }
}
