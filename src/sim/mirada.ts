/**
 * La mirada es un cono de luz. Lo que está adentro queda fijo.
 * El campo de visión lo calcula rot.js (sombreado preciso); acá se recorta al ángulo del cono
 * y se le da una intensidad que cae con la distancia, para que el render la use tal cual.
 */

import { FOV } from 'rot-js';
import { DIRECCIONES, distanciaPasos, indice, type Dir8, type Vec } from '@/core/tipos';
import { dejaPasarLuz, type Mapa } from '@/gen/ciudad';
import { CONO } from '@/sim/constantes';

/** La luz del cono sobre cada celda: 0 fuera, 255 en el origen, decreciendo con la distancia. */
export function calcularLuz(mapa: Mapa, origen: Vec, dir: Dir8): Uint8Array {
  const luz = new Uint8Array(mapa.ancho * mapa.alto);
  const frente = DIRECCIONES[dir] as Vec;
  const anguloFrente = Math.atan2(frente.y, frente.x);

  const fov = new FOV.PreciseShadowcasting((x, y) => dejaPasarLuz(mapa, { x, y }));
  fov.compute(origen.x, origen.y, CONO.alcance, (x, y, r, visibilidad) => {
    if (x < 0 || y < 0 || x >= mapa.ancho || y >= mapa.alto) return;
    if (visibilidad <= 0) return;
    const pasos = distanciaPasos(origen, { x, y });
    if (pasos > CONO.halo) {
      let diferencia = Math.atan2(y - origen.y, x - origen.x) - anguloFrente;
      while (diferencia > Math.PI) diferencia -= 2 * Math.PI;
      while (diferencia < -Math.PI) diferencia += 2 * Math.PI;
      if (Math.abs(diferencia) > CONO.medioAngulo) return;
    }
    const caida = 1 - r / (CONO.alcance + 1);
    luz[indice(x, y, mapa.ancho)] = Math.max(1, Math.round(255 * visibilidad * caida));
  });
  return luz;
}

export function estaIluminado(luz: Uint8Array, mapa: Mapa, pos: Vec): boolean {
  if (pos.x < 0 || pos.y < 0 || pos.x >= mapa.ancho || pos.y >= mapa.alto) return false;
  return (luz[indice(pos.x, pos.y, mapa.ancho)] as number) > 0;
}
