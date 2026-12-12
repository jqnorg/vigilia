import { describe, expect, it } from 'vitest';
import { crearRng } from '@/core/rng';
import { DIRECCIONES, dirDesdeVector, distanciaPasos, indice, mover, type Dir8, type Vec } from '@/core/tipos';
import { CELDA, generarCiudad, type Mapa } from '@/gen/ciudad';
import { CONO } from '@/sim/constantes';
import { calcularLuz, estaIluminado } from '@/sim/mirada';

/** Una plaza vacía, para probar el cono sin paredes. */
function plaza(lado: number): Mapa {
  return {
    ancho: lado,
    alto: lado,
    celdas: new Uint8Array(lado * lado).fill(CELDA.calle),
    trazado: 'damero',
    escala: 1,
    manzanas: [],
    puertas: [],
    esquinas: [],
    faroles: [],
  };
}

describe('sim/mirada', () => {
  it('el origen y su halo siempre están iluminados, mire a donde mire', () => {
    const mapa = plaza(21);
    const centro: Vec = { x: 10, y: 10 };
    for (let d = 0; d < 8; d++) {
      const luz = calcularLuz(mapa, centro, d as Dir8);
      expect(luz[indice(10, 10, 21)]).toBe(255);
      for (let dd = 0; dd < 8; dd++) expect(estaIluminado(luz, mapa, mover(centro, dd as Dir8))).toBe(true);
    }
  });

  it('ilumina hacia adelante y no hacia atrás, y cae con la distancia', () => {
    const mapa = plaza(41);
    const centro: Vec = { x: 20, y: 20 };
    for (let d = 0; d < 8; d++) {
      const dir = d as Dir8;
      const luz = calcularLuz(mapa, centro, dir);
      const frente = DIRECCIONES[dir]!;
      const adelante3 = { x: centro.x + frente.x * 3, y: centro.y + frente.y * 3 };
      const adelante6 = { x: centro.x + frente.x * 6, y: centro.y + frente.y * 6 };
      const atras3 = { x: centro.x - frente.x * 3, y: centro.y - frente.y * 3 };
      expect(estaIluminado(luz, mapa, adelante3)).toBe(true);
      expect(estaIluminado(luz, mapa, adelante6)).toBe(true);
      expect(estaIluminado(luz, mapa, atras3)).toBe(false);
      expect(luz[indice(adelante3.x, adelante3.y, 41)]!).toBeGreaterThan(luz[indice(adelante6.x, adelante6.y, 41)]!);
    }
  });

  it('no pasa el alcance ni el ángulo del cono', () => {
    const lado = CONO.alcance * 2 + 7;
    const mapa = plaza(lado);
    const centro: Vec = { x: Math.floor(lado / 2), y: Math.floor(lado / 2) };
    const luz = calcularLuz(mapa, centro, 0);
    for (let y = 0; y < lado; y++) {
      for (let x = 0; x < lado; x++) {
        if (!estaIluminado(luz, mapa, { x, y })) continue;
        const pasos = distanciaPasos(centro, { x, y });
        expect(pasos).toBeLessThanOrEqual(CONO.alcance);
        if (pasos > CONO.halo) {
          const angulo = Math.abs(Math.atan2(y - centro.y, x - centro.x));
          expect(angulo).toBeLessThanOrEqual(CONO.medioAngulo + 1e-9);
        }
      }
    }
  });

  it('las paredes tapan la luz', () => {
    const mapa = generarCiudad(crearRng('paredes').bifurcar('ciudad'));
    // Parado en el frente de una puerta mirando hacia ella: la puerta se ve, el fondo de la manzana no.
    let probadas = 0;
    for (const puerta of mapa.puertas) {
      const dx = puerta.pos.x - puerta.frente.x;
      const dy = puerta.pos.y - puerta.frente.y;
      const fondo = { x: puerta.pos.x + dx * 3, y: puerta.pos.y + dy * 3 };
      const medio = { x: puerta.pos.x + dx, y: puerta.pos.y + dy };
      if (mapa.celdas[indice(medio.x, medio.y, mapa.ancho)] !== CELDA.pared) continue;
      if (mapa.celdas[indice(fondo.x, fondo.y, mapa.ancho)] !== CELDA.pared) continue;
      const luz = calcularLuz(mapa, puerta.frente, dirDesdeVector(dx, dy));
      expect(estaIluminado(luz, mapa, puerta.pos)).toBe(true);
      expect(estaIluminado(luz, mapa, fondo)).toBe(false);
      probadas++;
    }
    expect(probadas).toBeGreaterThan(0);
  });

  it('es determinista', () => {
    const mapa = generarCiudad(crearRng('luz').bifurcar('ciudad'));
    const origen = mapa.puertas[0]!.frente;
    expect(Array.from(calcularLuz(mapa, origen, 5))).toEqual(Array.from(calcularLuz(mapa, origen, 5)));
  });
});
