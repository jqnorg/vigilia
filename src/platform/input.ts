/**
 * Los controles del juego, en una sola puerta (regla 4): teclado, palanca táctil de un pulgar
 * (o el mouse arrastrando) y joystick. El render sólo pregunta "hacia dónde" y "qué acción".
 *
 * Teclado: flechas o WASD mueven; R mantenida rebobina; espacio reinicia; N cambia de semilla;
 * M alterna el movimiento reducido.
 * Táctil: apoyar el dedo en cualquier lado y arrastrar; la dirección es la del arrastre.
 * Joystick: palanca izquierda o cruceta; A reinicia, B mantenido rebobina, Y cambia de semilla.
 */

import { dirDesdeVector, type Dir8 } from '@/core/tipos';

export type Accion = 'rebobinar' | 'reiniciar' | 'nuevaSemilla' | 'movimientoReducido';

const TECLAS_DIRECCION: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  KeyW: [0, -1],
  KeyS: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
};

const TECLAS_ACCION: Record<string, Accion> = {
  KeyR: 'rebobinar',
  Backspace: 'rebobinar',
  Space: 'reiniciar',
  Enter: 'reiniciar',
  KeyN: 'nuevaSemilla',
  KeyM: 'movimientoReducido',
};

/** Botones estándar del joystick: A, B, Y. */
const BOTONES_ACCION: Record<number, Accion> = { 0: 'reiniciar', 1: 'rebobinar', 3: 'nuevaSemilla' };

/** Cuánto hay que arrastrar el dedo para que cuente como dirección, en píxeles de pantalla. */
const ZONA_MUERTA_PX = 14;
const ZONA_MUERTA_PALANCA = 0.4;

export class Controles {
  private readonly teclas = new Set<string>();
  private readonly mantenidas = new Set<Accion>();
  private readonly pendientes = new Set<Accion>();
  private arrastre: { id: number; x0: number; y0: number; dx: number; dy: number } | null = null;
  private readonly botonesAnteriores = new Set<number>();

  private readonly alBajarTecla = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    if (e.code in TECLAS_DIRECCION) {
      this.teclas.add(e.code);
      e.preventDefault();
    }
    const accion = TECLAS_ACCION[e.code];
    if (accion) {
      this.mantener(accion, true);
      this.disparar(accion);
      e.preventDefault();
    }
  };

  private readonly alSoltarTecla = (e: KeyboardEvent): void => {
    this.teclas.delete(e.code);
    const accion = TECLAS_ACCION[e.code];
    if (accion) this.mantener(accion, false);
  };

  private readonly alApoyar = (e: PointerEvent): void => {
    if (this.arrastre !== null) return;
    this.arrastre = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 };
    e.preventDefault();
  };

  private readonly alMover = (e: PointerEvent): void => {
    if (this.arrastre === null || e.pointerId !== this.arrastre.id) return;
    this.arrastre.dx = e.clientX - this.arrastre.x0;
    this.arrastre.dy = e.clientY - this.arrastre.y0;
  };

  private readonly alLevantar = (e: PointerEvent): void => {
    if (this.arrastre !== null && e.pointerId === this.arrastre.id) this.arrastre = null;
  };

  private readonly alPerderFoco = (): void => {
    this.teclas.clear();
    this.mantenidas.clear();
    this.arrastre = null;
  };

  constructor(private readonly superficie: HTMLElement) {
    window.addEventListener('keydown', this.alBajarTecla);
    window.addEventListener('keyup', this.alSoltarTecla);
    window.addEventListener('blur', this.alPerderFoco);
    superficie.addEventListener('pointerdown', this.alApoyar);
    window.addEventListener('pointermove', this.alMover);
    window.addEventListener('pointerup', this.alLevantar);
    window.addEventListener('pointercancel', this.alLevantar);
  }

  /** Lee el joystick, que no manda eventos: llamar una vez por cuadro antes de preguntar. */
  sondear(): void {
    const palanca = this.palanca();
    if (!palanca) return;
    for (let i = 0; i < palanca.buttons.length; i++) {
      const accion = BOTONES_ACCION[i];
      if (!accion) continue;
      const apretado = palanca.buttons[i]?.pressed ?? false;
      const antes = this.botonesAnteriores.has(i);
      if (apretado && !antes) {
        this.disparar(accion);
        this.botonesAnteriores.add(i);
      }
      if (!apretado && antes) this.botonesAnteriores.delete(i);
      this.mantener(accion, apretado);
    }
  }

  /** Hacia dónde quiere ir el jugador ahora, o null si no empuja en ninguna dirección. */
  direccion(): Dir8 | null {
    let dx = 0;
    let dy = 0;
    for (const codigo of this.teclas) {
      const d = TECLAS_DIRECCION[codigo];
      if (d) {
        dx += d[0];
        dy += d[1];
      }
    }
    if (dx !== 0 || dy !== 0) return dirDesdeVector(dx, dy);

    if (this.arrastre !== null) {
      const { dx: ax, dy: ay } = this.arrastre;
      if (Math.hypot(ax, ay) >= ZONA_MUERTA_PX) return dirDesdeVector(ax, ay);
      return null;
    }

    const palanca = this.palanca();
    if (palanca) {
      const ex = palanca.axes[0] ?? 0;
      const ey = palanca.axes[1] ?? 0;
      if (Math.hypot(ex, ey) >= ZONA_MUERTA_PALANCA) return dirDesdeVector(ex, ey);
      const cruceta = [
        palanca.buttons[15]?.pressed ? 1 : 0, // derecha
        palanca.buttons[14]?.pressed ? -1 : 0, // izquierda
        palanca.buttons[13]?.pressed ? 1 : 0, // abajo
        palanca.buttons[12]?.pressed ? -1 : 0, // arriba
      ];
      const cx = (cruceta[0] ?? 0) + (cruceta[1] ?? 0);
      const cy = (cruceta[2] ?? 0) + (cruceta[3] ?? 0);
      if (cx !== 0 || cy !== 0) return dirDesdeVector(cx, cy);
    }
    return null;
  }

  /** La acción está apretada ahora (para rebobinar mientras se mantiene). */
  mantenida(accion: Accion): boolean {
    return this.mantenidas.has(accion);
  }

  /** La acción se disparó desde la última vez que se preguntó. */
  consumir(accion: Accion): boolean {
    return this.pendientes.delete(accion);
  }

  /** Dispara una acción desde afuera (por ejemplo, una palabra tocada en la interfaz). */
  disparar(accion: Accion): void {
    this.pendientes.add(accion);
  }

  mantener(accion: Accion, activa: boolean): void {
    if (activa) this.mantenidas.add(accion);
    else this.mantenidas.delete(accion);
  }

  destruir(): void {
    window.removeEventListener('keydown', this.alBajarTecla);
    window.removeEventListener('keyup', this.alSoltarTecla);
    window.removeEventListener('blur', this.alPerderFoco);
    this.superficie.removeEventListener('pointerdown', this.alApoyar);
    window.removeEventListener('pointermove', this.alMover);
    window.removeEventListener('pointerup', this.alLevantar);
    window.removeEventListener('pointercancel', this.alLevantar);
  }

  private palanca(): Gamepad | null {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return null;
    for (const g of navigator.getGamepads()) if (g && g.connected) return g;
    return null;
  }
}
