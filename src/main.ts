import Phaser from 'phaser';
import { semillaInicial } from '@/platform/arranque';
import { EscenaNoche } from '@/render/EscenaNoche';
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
  });

  // La escena se agrega con sus datos, y no en la configuración, para que no arranque una vez sin semilla.
  juego.events.once(Phaser.Core.Events.READY, () => {
    juego.scene.add(EscenaNoche.CLAVE, EscenaNoche, true, { semilla });
  });
}

void arrancar();
