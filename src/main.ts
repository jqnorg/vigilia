import Phaser from 'phaser';
import { semillaInicial } from '@/platform/arranque';
import { EscenaArranque } from '@/render/EscenaArranque';
import { colorCss } from '@/render/palette';
import { cargarTipografias } from '@/render/tipografias';

/** Resolución lógica del juego. La pantalla real escala manteniendo la proporción (paisaje, 16:9). */
const ANCHO = 960;
const ALTO = 540;

async function arrancar(): Promise<void> {
  const semilla = semillaInicial();
  await cargarTipografias();

  const juego = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'juego',
    width: ANCHO,
    height: ALTO,
    backgroundColor: colorCss('negro'),
    pixelArt: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [EscenaArranque],
  });

  juego.events.once(Phaser.Core.Events.READY, () => {
    juego.scene.start(EscenaArranque.CLAVE, { semilla });
  });

  if (import.meta.env.DEV) {
    window.__vigilia = { semilla };
  }
}

void arrancar();
