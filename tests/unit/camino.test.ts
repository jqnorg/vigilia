import { describe, expect, it } from 'vitest';
import { crearRng } from '@/core/rng';
import { distanciaPasos, type Vec } from '@/core/tipos';
import { esTransitable, generarCiudad, puedeMoverse } from '@/gen/ciudad';
import { dirDesdeVector } from '@/core/tipos';
import { alcanceEnPasos, buscarCamino } from '@/sim/camino';

describe('sim/camino', () => {
  const mapa = generarCiudad(crearRng('caminos').bifurcar('ciudad'));

  it('encuentra un camino entre dos puertas cualesquiera y cada paso respeta la regla de movimiento', () => {
    for (let a = 0; a < mapa.puertas.length; a += 5) {
      for (let b = 1; b < mapa.puertas.length; b += 7) {
        const desde = mapa.puertas[a]!.pos;
        const hasta = mapa.puertas[b]!.pos;
        const camino = buscarCamino(mapa, desde, hasta);
        expect(camino).not.toBeNull();
        let actual = desde;
        for (const celda of camino!) {
          expect(distanciaPasos(actual, celda)).toBe(1);
          expect(puedeMoverse(mapa, actual, dirDesdeVector(celda.x - actual.x, celda.y - actual.y))).toBe(true);
          actual = celda;
        }
        if (camino!.length > 0) expect(actual).toEqual(hasta);
      }
    }
  });

  it('origen igual a destino da camino vacío y un destino en pared da null', () => {
    const puerta = mapa.puertas[0]!;
    expect(buscarCamino(mapa, puerta.pos, puerta.pos)).toEqual([]);
    const manzana = mapa.manzanas.find((m) => m.celdas.length >= 20)!;
    const i = manzana.celdas[Math.floor(manzana.celdas.length / 2)]!;
    const pared: Vec = { x: i % mapa.ancho, y: Math.floor(i / mapa.ancho) };
    expect(esTransitable(mapa, pared)).toBe(false);
    expect(buscarCamino(mapa, puerta.pos, pared)).toBeNull();
  });

  it('es determinista', () => {
    const a = buscarCamino(mapa, mapa.puertas[0]!.pos, mapa.puertas[9]!.pos);
    const b = buscarCamino(mapa, mapa.puertas[0]!.pos, mapa.puertas[9]!.pos);
    expect(a).toEqual(b);
  });

  it('alcanceEnPasos no incluye el origen y respeta la cota de pasos', () => {
    const origen = mapa.puertas[0]!.frente;
    const alcance = alcanceEnPasos(mapa, origen, 3);
    expect(alcance.has(origen.y * mapa.ancho + origen.x)).toBe(false);
    for (const [i, pasos] of alcance) {
      expect(pasos).toBeGreaterThanOrEqual(1);
      expect(pasos).toBeLessThanOrEqual(3);
      const celda = { x: i % mapa.ancho, y: Math.floor(i / mapa.ancho) };
      expect(distanciaPasos(origen, celda)).toBeLessThanOrEqual(3);
      expect(buscarCamino(mapa, origen, celda)!.length).toBe(pasos);
    }
  });
});
