import { describe, expect, it } from 'vitest';
import { crearRng, rngDesdeEstado, semillaDesdeEntropia } from '@/core/rng';

describe('core/rng', () => {
  it('la misma semilla produce la misma secuencia', () => {
    const a = crearRng('arrabal-1');
    const b = crearRng('arrabal-1');
    const secuenciaA = Array.from({ length: 50 }, () => a.siguiente());
    const secuenciaB = Array.from({ length: 50 }, () => b.siguiente());
    expect(secuenciaA).toEqual(secuenciaB);
  });

  it('semillas distintas producen secuencias distintas, incluso si se parecen', () => {
    const a = crearRng('arrabal-1');
    const b = crearRng('arrabal-2');
    const secuenciaA = Array.from({ length: 10 }, () => a.siguiente());
    const secuenciaB = Array.from({ length: 10 }, () => b.siguiente());
    expect(secuenciaA).not.toEqual(secuenciaB);
  });

  it('siguiente() queda en [0, 1) y entero() respeta los límites', () => {
    const rng = crearRng('limites');
    const vistos = new Set<number>();
    for (let i = 0; i < 5000; i++) {
      const x = rng.siguiente();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
      const n = rng.entero(3, 7);
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(7);
      vistos.add(n);
    }
    expect([...vistos].sort()).toEqual([3, 4, 5, 6, 7]);
  });

  it('entero() rechaza límites no enteros o invertidos', () => {
    const rng = crearRng('errores');
    expect(() => rng.entero(1.5, 3)).toThrow(RangeError);
    expect(() => rng.entero(5, 2)).toThrow(RangeError);
    expect(() => rng.elegir([])).toThrow(RangeError);
    expect(() => crearRng('')).toThrow(RangeError);
  });

  it('mezclar() devuelve una permutación sin tocar la original', () => {
    const rng = crearRng('mezcla');
    const original = [1, 2, 3, 4, 5, 6, 7, 8];
    const mezclada = rng.mezclar(original);
    expect(original).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(mezclada.slice().sort((x, y) => x - y)).toEqual(original);
    expect(mezclada).not.toEqual(original);
  });

  it('bifurcar() depende sólo de la semilla raíz y la etiqueta, no de cuánto se consumió', () => {
    const raiz1 = crearRng('caso-7');
    const raiz2 = crearRng('caso-7');
    for (let i = 0; i < 100; i++) raiz2.siguiente();

    const ciudad1 = raiz1.bifurcar('ciudad');
    const ciudad2 = raiz2.bifurcar('ciudad');
    expect(ciudad1.siguiente()).toBe(ciudad2.siguiente());

    const rutina = raiz1.bifurcar('rutina');
    expect(rutina.siguiente()).not.toBe(crearRng('caso-7').bifurcar('ciudad').siguiente());
  });

  it('el estado se serializa y se restaura exactamente', () => {
    const rng = crearRng('guardado');
    for (let i = 0; i < 17; i++) rng.siguiente();
    const copia = rngDesdeEstado(JSON.parse(JSON.stringify(rng.estado())));
    for (let i = 0; i < 20; i++) expect(copia.siguiente()).toBe(rng.siguiente());
  });

  it('semillaDesdeEntropia() es legible y determinista para la misma entropía', () => {
    const s = semillaDesdeEntropia(1_700_000_000_000);
    expect(s).toMatch(/^[abcdefghjkmnpqrstuvwxyz23456789]{8}$/);
    expect(semillaDesdeEntropia(1_700_000_000_000)).toBe(s);
    expect(semillaDesdeEntropia(1_700_000_000_001)).not.toBe(s);
  });
});
