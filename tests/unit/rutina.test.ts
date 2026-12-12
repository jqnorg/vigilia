import { describe, expect, it } from 'vitest';
import { crearRng } from '@/core/rng';
import { generarCiudad } from '@/gen/ciudad';
import { generarRutina } from '@/gen/rutina';
import { buscarCamino } from '@/sim/camino';

describe('gen/rutina', () => {
  it.each(Array.from({ length: 50 }, (_, i) => `rutina-${i}`))('%s: sale de casa, pasa por paradas distintas y vuelve', (semilla) => {
    const raiz = crearRng(semilla);
    const mapa = generarCiudad(raiz.bifurcar('ciudad'));
    const rutina = generarRutina(raiz.bifurcar('rutina'), mapa);
    const casa = mapa.puertas[rutina.casa]!;
    expect(casa.tipo).toBe('casa');
    expect(rutina.paradas.length).toBeGreaterThanOrEqual(4);
    expect(rutina.paradas.length).toBeLessThanOrEqual(6);
    const ultima = rutina.paradas[rutina.paradas.length - 1]!;
    expect(ultima.puerta).toBe(rutina.casa);
    expect(ultima.espera).toBe(0);

    let anterior = rutina.casa;
    let pos = casa.frente;
    for (const parada of rutina.paradas) {
      expect(parada.puerta).not.toBe(anterior === rutina.casa && parada === ultima ? -1 : anterior);
      const puerta = mapa.puertas[parada.puerta]!;
      expect(buscarCamino(mapa, pos, puerta.pos)).not.toBeNull();
      pos = puerta.pos;
      anterior = parada.puerta;
    }
  });

  it('es determinista', () => {
    const hacer = () => {
      const raiz = crearRng('r');
      return generarRutina(raiz.bifurcar('rutina'), generarCiudad(raiz.bifurcar('ciudad')));
    };
    expect(hacer()).toEqual(hacer());
  });
});
