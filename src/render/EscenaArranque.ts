import Phaser from 'phaser';
import { colorCss } from '@/render/palette';
import { TIPOGRAFIAS } from '@/render/tipografias';

export interface DatosArranque {
  readonly semilla: string;
}

/**
 * Pantalla mínima del esqueleto: muestra la semilla de la partida.
 * La reemplaza la escena de la noche cuando exista la capa 1.
 */
export class EscenaArranque extends Phaser.Scene {
  static readonly CLAVE = 'arranque';

  constructor() {
    super(EscenaArranque.CLAVE);
  }

  create(datos: DatosArranque): void {
    const { width, height } = this.scale;
    this.add
      .text(width / 2, height / 2, `semilla: ${datos.semilla}`, {
        fontFamily: `"${TIPOGRAFIAS.maquina}"`,
        fontSize: '28px',
        color: colorCss('cremaNiebla'),
      })
      .setOrigin(0.5);
  }
}
