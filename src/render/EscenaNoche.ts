/**
 * La escena de la noche: dibuja el estado de la simulación y nada más (regla 3).
 * Corre la simulación a ticks fijos e interpola entre el tick anterior y el actual.
 *
 * Capas, de abajo arriba: el mapa a oscuras (adoquines apenas visibles), la luz (cono y faroles),
 * los cuerpos (siluetas provisorias), el grano de película y la interfaz escrita a máquina.
 */

import Phaser from 'phaser';
import { ESCALA } from '@/core/escala';
import { crearRng, type Rng } from '@/core/rng';
import { indice, type Vec } from '@/core/tipos';
import { CELDA, type Mapa } from '@/gen/ciudad';
import { semillaNueva } from '@/platform/arranque';
import { exponerParaPruebas } from '@/platform/depuracion';
import { Controles } from '@/platform/input';
import { Pantalla } from '@/platform/pantalla';
import { CONO, DERIVA, TICKS_POR_SEGUNDO } from '@/sim/constantes';
import type { Cuerpo, Estado, EstadoDeriva } from '@/sim/estado';
import { Historia } from '@/sim/historia';
import { PALETA, colorCss } from '@/render/palette';
import { TIPOGRAFIAS } from '@/render/tipografias';

/** Píxeles por cuadra: la escala visual de la ciudad, que no cambia con la resolución de la grilla. */
export const CUADRA_PX = 24;
/** Píxeles por celda de movimiento. */
export const CELDA_PX = CUADRA_PX / ESCALA;
const MS_POR_TICK = 1000 / TICKS_POR_SEGUNDO;
/** Al rebobinar, cuántos ticks por cuadro se deshacen: a 60 cuadros por segundo, el triple de la velocidad normal. */
const TICKS_REBOBINADO_POR_CUADRO = TICKS_POR_SEGUNDO / 20;

export interface DatosNoche {
  readonly semilla: string;
}

interface Profundidad {
  mapa: number;
  luz: number;
  cuerpos: number;
  grano: number;
  interfaz: number;
}
const PROFUNDIDAD: Profundidad = { mapa: 0, luz: 1, cuerpos: 2, grano: 10, interfaz: 20 };

export class EscenaNoche extends Phaser.Scene {
  static readonly CLAVE = 'noche';

  private historia!: Historia;
  private controles!: Controles;
  private pantalla!: Pantalla;
  private rngVisual!: Rng;
  private acumulado = 0;
  private rebobinadoAcumulado = 0;
  private cuadro = 0;

  private capaMapa!: Phaser.GameObjects.Graphics;
  private capaLuz!: Phaser.GameObjects.Graphics;
  private capaCuerpos!: Phaser.GameObjects.Graphics;
  private grano!: Phaser.GameObjects.TileSprite;
  private mapaDibujado: Mapa | null = null;

  private textoSemilla!: Phaser.GameObjects.Text;
  private textoEstado!: Phaser.GameObjects.Text;
  private textoAcciones: Phaser.GameObjects.Text[] = [];

  constructor() {
    super(EscenaNoche.CLAVE);
  }

  create(datos: DatosNoche): void {
    this.historia = new Historia(datos.semilla);
    this.controles = new Controles(this.game.canvas.parentElement ?? this.game.canvas);
    this.pantalla = new Pantalla();
    this.rngVisual = crearRng(`visual:${datos.semilla}`);

    this.capaMapa = this.add.graphics().setDepth(PROFUNDIDAD.mapa);
    this.capaLuz = this.add.graphics().setDepth(PROFUNDIDAD.luz);
    this.capaCuerpos = this.add.graphics().setDepth(PROFUNDIDAD.cuerpos);
    this.crearGrano();
    this.crearInterfaz();

    this.cameras.main.setRoundPixels(true);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.controles.destruir());

    const historia = this.historia;
    exponerParaPruebas({
      get semilla() {
        return historia.semilla;
      },
      resumen: () => {
        const e = this.historia.actual;
        return {
          tick: e.tick,
          fase: e.fase,
          trazado: e.mapa.trazado,
          vigilante: { x: e.vigilante.pos.x, y: e.vigilante.pos.y, dir: e.vigilante.dir },
          objetivo: { x: e.objetivo.pos.x, y: e.objetivo.pos.y, visto: e.objetivo.visto, temblando: e.objetivo.deriva.fase === 'temblando' },
        };
      },
    });
  }

  override update(_tiempo: number, delta: number): void {
    this.cuadro++;
    this.controles.sondear();

    if (this.controles.consumir('reiniciar')) this.historia.reiniciar();
    if (this.controles.consumir('nuevaSemilla')) this.reiniciarCon(semillaNueva());
    if (this.controles.consumir('movimientoReducido')) this.pantalla.alternarMovimientoReducido();

    if (this.controles.mantenida('rebobinar')) {
      this.rebobinadoAcumulado += TICKS_REBOBINADO_POR_CUADRO;
      const ticks = Math.floor(this.rebobinadoAcumulado);
      if (ticks > 0) {
        this.historia.rebobinar(ticks);
        this.rebobinadoAcumulado -= ticks;
      }
      this.acumulado = 0;
    } else {
      this.acumulado += Math.min(delta, 250);
      while (this.acumulado >= MS_POR_TICK) {
        this.historia.avanzar({ dir: this.controles.direccion() });
        this.acumulado -= MS_POR_TICK;
      }
    }

    const estado = this.historia.actual;
    const alpha = this.acumulado / MS_POR_TICK;
    this.dibujar(estado, alpha);
  }

  private reiniciarCon(semilla: string): void {
    this.historia.reiniciar(semilla);
    this.rngVisual = crearRng(`visual:${semilla}`);
    this.textoSemilla.setText(`semilla ${semilla}`);
  }

  // ---- Dibujo -------------------------------------------------------------------------------

  private dibujar(estado: Estado, alpha: number): void {
    if (this.mapaDibujado !== estado.mapa) this.dibujarMapa(estado.mapa);

    const vigilantePx = this.posicionInterpolada(estado.vigilante, estado.tick, alpha);
    const camara = this.cameras.main;
    camara.setBounds(0, 0, estado.mapa.ancho * CELDA_PX, estado.mapa.alto * CELDA_PX);
    camara.centerOn(vigilantePx.x, vigilantePx.y);

    this.dibujarLuz(estado, vigilantePx);
    this.dibujarCuerpos(estado, alpha, vigilantePx);
    this.animarGrano();
    this.actualizarInterfaz(estado);
  }

  /** El mapa a oscuras se dibuja una vez por mapa: adoquines apenas visibles y puertas marcadas. */
  private dibujarMapa(mapa: Mapa): void {
    const g = this.capaMapa;
    g.clear();
    for (let y = 0; y < mapa.alto; y++) {
      for (let x = 0; x < mapa.ancho; x++) {
        const c = mapa.celdas[indice(x, y, mapa.ancho)];
        if (c === CELDA.calle) {
          // Adoquines: una celda, con una línea oscura entre piedras.
          g.fillStyle(PALETA.cremaNiebla, 0.045);
          g.fillRect(x * CELDA_PX, y * CELDA_PX, CELDA_PX - 1, CELDA_PX - 1);
        } else if (c === CELDA.puerta) {
          g.fillStyle(PALETA.cremaNiebla, 0.22);
          g.fillRect(x * CELDA_PX, y * CELDA_PX, CELDA_PX, CELDA_PX);
        }
      }
    }
    this.mapaDibujado = mapa;
  }

  private dibujarLuz(estado: Estado, vigilantePx: Vec): void {
    const g = this.capaLuz;
    g.clear();
    const { mapa, luz } = estado;

    // Faroles: un halo de sodio y el poste. Si tiemblan, se anuncian.
    for (const farol of estado.faroles) {
      const centro = this.centroDeCelda(farol.pos);
      const temblor = this.desplazamientoDeTemblor(farol.deriva);
      const cx = centro.x + temblor.x;
      const cy = centro.y + temblor.y;
      for (const [radio, alfa] of [
        [3.2, 0.035],
        [2.2, 0.06],
        [1.2, 0.11],
      ] as const) {
        g.fillStyle(PALETA.naranjaSodio, alfa);
        g.fillCircle(cx, cy, radio * CUADRA_PX);
      }
      g.fillStyle(PALETA.naranjaSodio, 0.9);
      g.fillCircle(cx, cy, 3);
      this.dibujarAvisoDeDeriva(g, farol.deriva, cx, cy, 8);
    }

    // El cono: cada celda con su intensidad. La niebla se come los bordes.
    // Sólo se recorre el cuadrado donde puede haber luz, no el mapa entero.
    const v = estado.vigilante.pos;
    const y0 = Math.max(0, v.y - CONO.alcance);
    const y1 = Math.min(mapa.alto - 1, v.y + CONO.alcance);
    const x0 = Math.max(0, v.x - CONO.alcance);
    const x1 = Math.min(mapa.ancho - 1, v.x + CONO.alcance);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = indice(x, y, mapa.ancho);
        const l = luz[i] as number;
        if (l === 0) continue;
        const f = l / 255;
        const c = mapa.celdas[i];
        if (c === CELDA.pared) {
          g.fillStyle(PALETA.cremaNiebla, 0.06 + 0.1 * f);
        } else if (c === CELDA.puerta) {
          g.fillStyle(PALETA.cremaNiebla, 0.25 + 0.35 * f);
        } else {
          g.fillStyle(PALETA.naranjaSodio, 0.05 + 0.33 * f);
        }
        g.fillRect(x * CELDA_PX, y * CELDA_PX, CELDA_PX, CELDA_PX);
      }
    }

    // La linterna misma, alrededor del vigilante.
    g.fillStyle(PALETA.naranjaSodio, 0.12);
    g.fillCircle(vigilantePx.x, vigilantePx.y, CUADRA_PX * 1.4);
  }

  private dibujarCuerpos(estado: Estado, alpha: number, vigilantePx: Vec): void {
    const g = this.capaCuerpos;
    g.clear();

    // El objetivo: silueta con sombrero (PROVISORIA; la definitiva la dibuja el autor).
    const o = estado.objetivo;
    const objetivoPx = this.posicionInterpolada(o, estado.tick, alpha);
    const temblor = this.desplazamientoDeTemblor(o.deriva);
    const ox = objetivoPx.x + temblor.x;
    const oy = objetivoPx.y + temblor.y;
    if (o.deriva.fase === 'temblando') {
      // Desenfoque: copias corridas a los lados.
      for (const dx of [-4, 4]) this.silueta(g, ox + dx, oy, true, PALETA.cremaNiebla, 0.18);
    }
    const alfaObjetivo = estado.fase === 'alcanzado' ? 1 : o.visto ? 0.92 : 0.3;
    this.silueta(g, ox, oy, true, PALETA.cremaNiebla, alfaObjetivo);
    if (estado.fase === 'alcanzado') {
      g.lineStyle(2, PALETA.naranjaSodio, 0.9);
      g.strokeCircle(ox, oy, CUADRA_PX * 0.8);
    }
    this.dibujarAvisoDeDeriva(g, o.deriva, ox, oy, CUADRA_PX * 0.7);

    // El vigilante: silueta sin rasgos (PROVISORIA).
    this.silueta(g, vigilantePx.x, vigilantePx.y, false, PALETA.cremaNiebla, 0.95);
  }

  private silueta(g: Phaser.GameObjects.Graphics, x: number, y: number, conSombrero: boolean, color: number, alfa: number): void {
    g.fillStyle(color, alfa);
    g.fillCircle(x, y - 5, 4);
    g.fillRect(x - 4, y - 1, 8, 10);
    if (conSombrero) g.fillRect(x - 7, y - 9, 14, 2);
  }

  /** Regla 5: la deriva se anuncia antes de ocurrir, y nunca sólo con color. */
  private dibujarAvisoDeDeriva(g: Phaser.GameObjects.Graphics, deriva: EstadoDeriva, x: number, y: number, radio: number): void {
    if (deriva.fase !== 'temblando') return;
    // Un contorno que se abre a medida que el aviso avanza: se entiende con o sin movimiento.
    const avance = Math.min(1, deriva.ticksTemblando / DERIVA.ticksTemblor);
    g.lineStyle(1, PALETA.verdeNeon, 0.8);
    g.strokeCircle(x, y, radio + 4 + avance * 10);
    if (!this.pantalla.movimientoReducido) {
      g.lineStyle(1, PALETA.verdeNeon, 0.35);
      g.strokeCircle(x, y, radio + 2 + avance * 20);
    }
  }

  /** El temblor de lo que está por derivar. En movimiento reducido, nada se mueve. */
  private desplazamientoDeTemblor(deriva: EstadoDeriva): Vec {
    if (deriva.fase !== 'temblando' || this.pantalla.movimientoReducido) return { x: 0, y: 0 };
    const fuerza = 1 + (deriva.ticksTemblando / DERIVA.ticksTemblor) * 3;
    return { x: this.rngVisual.real(-fuerza, fuerza), y: this.rngVisual.real(-fuerza, fuerza) };
  }

  private posicionInterpolada(cuerpo: Cuerpo, tick: number, alpha: number): Vec {
    const momento = tick - 1 + alpha;
    const t = Math.max(0, Math.min(1, (momento - cuerpo.tickPaso) / cuerpo.duracionPaso));
    const desde = this.centroDeCelda(cuerpo.posAnterior);
    const hasta = this.centroDeCelda(cuerpo.pos);
    return { x: desde.x + (hasta.x - desde.x) * t, y: desde.y + (hasta.y - desde.y) * t };
  }

  private centroDeCelda(pos: Vec): Vec {
    return { x: pos.x * CELDA_PX + CELDA_PX / 2, y: pos.y * CELDA_PX + CELDA_PX / 2 };
  }

  // ---- Grano y trama ------------------------------------------------------------------------

  private crearGrano(): void {
    const lado = 128;
    const textura = this.textures.createCanvas('grano', lado, lado);
    if (!textura) return;
    const ctx = textura.getContext();
    const rng = crearRng('grano');
    const imagen = ctx.createImageData(lado, lado);
    const crema = PALETA.cremaNiebla;
    for (let i = 0; i < lado * lado; i++) {
      const x = i % lado;
      const y = Math.floor(i / lado);
      const trama = x % 3 === 0 && y % 3 === 0 ? 10 : 0;
      imagen.data[i * 4] = (crema >> 16) & 0xff;
      imagen.data[i * 4 + 1] = (crema >> 8) & 0xff;
      imagen.data[i * 4 + 2] = crema & 0xff;
      imagen.data[i * 4 + 3] = Math.floor(rng.real(0, 22)) + trama;
    }
    ctx.putImageData(imagen, 0, 0);
    textura.refresh();
    const { width, height } = this.scale;
    this.grano = this.add.tileSprite(0, 0, width, height, 'grano').setOrigin(0).setScrollFactor(0).setDepth(PROFUNDIDAD.grano);
  }

  private animarGrano(): void {
    if (!this.grano || this.pantalla.movimientoReducido) return;
    if (this.cuadro % 3 !== 0) return;
    this.grano.setTilePosition(this.rngVisual.entero(0, 127), this.rngVisual.entero(0, 127));
  }

  // ---- Interfaz escrita a máquina -----------------------------------------------------------

  private crearInterfaz(): void {
    const { width, height } = this.scale;
    const estilo = { fontFamily: `"${TIPOGRAFIAS.maquina}"`, fontSize: '15px', color: colorCss('cremaNiebla') };

    this.textoSemilla = this.add.text(14, 10, `semilla ${this.historia.semilla}`, estilo).setAlpha(0.75).setScrollFactor(0).setDepth(PROFUNDIDAD.interfaz);
    this.textoEstado = this.add.text(14, height - 28, '', { ...estilo, fontSize: '18px' }).setScrollFactor(0).setDepth(PROFUNDIDAD.interfaz);

    // Las acciones son palabras que también se tocan: no hay botones.
    const acciones: Array<{ texto: string; accion: 'rebobinar' | 'reiniciar' | 'nuevaSemilla' | 'movimientoReducido'; mantener: boolean }> = [
      { texto: 'rebobinar', accion: 'rebobinar', mantener: true },
      { texto: 'otra vez', accion: 'reiniciar', mantener: false },
      { texto: 'otra semilla', accion: 'nuevaSemilla', mantener: false },
      { texto: 'quieto', accion: 'movimientoReducido', mantener: false },
    ];
    let x = width - 14;
    for (const a of [...acciones].reverse()) {
      const t = this.add.text(x, height - 28, a.texto, estilo).setOrigin(1, 0).setAlpha(0.6).setScrollFactor(0).setDepth(PROFUNDIDAD.interfaz);
      t.setInteractive({ useHandCursor: true });
      if (a.mantener) {
        t.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => this.controles.mantener(a.accion, true));
        t.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.controles.mantener(a.accion, false));
        t.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => this.controles.mantener(a.accion, false));
      } else {
        t.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => this.controles.disparar(a.accion));
      }
      this.textoAcciones.push(t);
      x -= t.width + 22;
    }
  }

  private actualizarInterfaz(estado: Estado): void {
    const texto = estado.fase === 'alcanzado' ? 'alcanzado' : estado.fase === 'escapado' ? 'se te escapó' : '';
    if (this.textoEstado.text !== texto) this.textoEstado.setText(texto);
    const quieto = this.textoAcciones[0];
    if (quieto) quieto.setAlpha(this.pantalla.movimientoReducido ? 1 : 0.6);
  }
}
