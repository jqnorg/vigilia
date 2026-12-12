import { describe, expect, it } from 'vitest';
import { ESCALA } from '@/core/escala';
import { crearRng } from '@/core/rng';
import { dirDesdeVector, indice, type Vec } from '@/core/tipos';
import { CELDA, OPCIONES_ARRABAL, TRAZADOS, alcanzables, celda, generarCiudad, puedeMoverse, type Mapa } from '@/gen/ciudad';

function verificarForma(mapa: Mapa): void {
  const conectadas = alcanzables(mapa, mapa.puertas[0]!.frente);
  let transitables = 0;
  for (let i = 0; i < mapa.celdas.length; i++) {
    if (mapa.celdas[i] !== CELDA.pared) transitables++;
  }
  expect(conectadas.size).toBe(transitables);
  expect(transitables).toBeGreaterThan(mapa.celdas.length * 0.2);
  expect(transitables).toBeLessThan(mapa.celdas.length * 0.7);

  for (const p of mapa.puertas) {
    expect(celda(mapa, p.pos)).toBe(CELDA.puerta);
    expect(celda(mapa, p.frente)).toBe(CELDA.calle);
  }
  expect(mapa.puertas.filter((p) => p.tipo === 'casa')).toHaveLength(1);
  expect(mapa.puertas.length).toBeGreaterThanOrEqual(4);
  expect(mapa.faroles.length).toBeGreaterThanOrEqual(1);
  expect(mapa.faroles.length).toBeLessThanOrEqual(45);
  expect(mapa.ancho).toBe(OPCIONES_ARRABAL.ancho * ESCALA);
  expect(mapa.escala).toBe(ESCALA);
  for (const f of mapa.faroles) expect(celda(mapa, f)).toBe(CELDA.calle);
  for (const m of mapa.manzanas) {
    for (const i of m.celdas) expect(mapa.celdas[i]).not.toBe(CELDA.calle);
  }
}

describe('gen/ciudad', () => {
  it('es determinista: la misma semilla da el mismo mapa', () => {
    const a = generarCiudad(crearRng('arrabal').bifurcar('ciudad'));
    const b = generarCiudad(crearRng('arrabal').bifurcar('ciudad'));
    expect(Array.from(a.celdas)).toEqual(Array.from(b.celdas));
    expect(a.puertas).toEqual(b.puertas);
    expect(a.faroles).toEqual(b.faroles);
    expect(a.trazado).toBe(b.trazado);
  });

  it('semillas distintas dan mapas distintos', () => {
    const a = generarCiudad(crearRng('arrabal-1').bifurcar('ciudad'));
    const b = generarCiudad(crearRng('arrabal-2').bifurcar('ciudad'));
    expect(Array.from(a.celdas)).not.toEqual(Array.from(b.celdas));
  });

  it('la semilla elige el trazado y todos los trazados aparecen', () => {
    const vistos = new Set<string>();
    for (let i = 0; i < 40; i++) vistos.add(generarCiudad(crearRng(`t-${i}`).bifurcar('ciudad')).trazado);
    expect([...vistos].sort()).toEqual([...TRAZADOS].sort());
  });

  describe.each(TRAZADOS)('trazado %s', (trazado) => {
    it.each(Array.from({ length: 80 }, (_, i) => `ciudad-${i}`))('%s: red conectada, puertas a la calle, faroles en esquinas', (semilla) => {
      const mapa = generarCiudad(crearRng(semilla).bifurcar('ciudad'), { ...OPCIONES_ARRABAL, trazado });
      expect(mapa.trazado).toBe(trazado);
      verificarForma(mapa);
    });
  });

  it('las diagonales tienen una plaza en el centro y el damero tiene chaflanes', () => {
    const diag = generarCiudad(crearRng('plaza').bifurcar('ciudad'), { ...OPCIONES_ARRABAL, trazado: 'diagonales' });
    const cx = Math.floor(diag.ancho / 2);
    const cy = Math.floor(diag.alto / 2);
    for (const [dx, dy] of [[0, 0], [-2, -2], [2, 2], [-2, 2], [2, -2]] as const) {
      expect(celda(diag, { x: cx + dx * ESCALA, y: cy + dy * ESCALA })).toBe(CELDA.calle);
    }
    // Las diagonales salen de la plaza a 45 grados: diez cuadras hacia el noroeste sigue siendo calle.
    expect(celda(diag, { x: cx - 10 * ESCALA, y: cy - 10 * ESCALA })).toBe(CELDA.calle);

    const damero = generarCiudad(crearRng('chaflan').bifurcar('ciudad'), { ...OPCIONES_ARRABAL, trazado: 'damero' });
    // Una manzana del damero, lejos de la avenida y los bordes: sus cuatro esquinas de caja son calle.
    const manzana = damero.manzanas.find(
      (m) => m.ancho >= 7 * ESCALA && m.alto >= 7 * ESCALA && m.ancho === m.alto && m.x > 2 * ESCALA && m.y > 2 * ESCALA,
    )!;
    expect(manzana).toBeDefined();
    // El chaflán corta la esquina en diagonal: la punta de la caja es calle, el centro del lado no.
    expect(celda(damero, { x: manzana.x, y: manzana.y })).toBe(CELDA.calle);
    expect(celda(damero, { x: manzana.x + 2, y: manzana.y })).toBe(CELDA.calle);
    expect(celda(damero, { x: manzana.x + manzana.ancho - 1, y: manzana.y + manzana.alto - 1 })).toBe(CELDA.calle);
    expect(celda(damero, { x: manzana.x + Math.floor(manzana.ancho / 2), y: manzana.y })).not.toBe(CELDA.calle);
  });

  it('no deja cortar esquinas en diagonal ni entrar en paredes', () => {
    const mapa = generarCiudad(crearRng('esquinas').bifurcar('ciudad'));
    let probadas = 0;
    for (const esquina of mapa.esquinas) {
      // La esquina tiene una celda de manzana en diagonal, con calle en las dos ortogonales.
      for (const [dx, dy] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ] as const) {
        const pared: Vec = { x: esquina.x + dx, y: esquina.y + dy };
        if (celda(mapa, pared) !== CELDA.pared) continue;
        const a: Vec = { x: esquina.x + dx, y: esquina.y };
        const b: Vec = { x: esquina.x, y: esquina.y + dy };
        if (celda(mapa, a) !== CELDA.calle || celda(mapa, b) !== CELDA.calle) continue;
        expect(puedeMoverse(mapa, esquina, dirDesdeVector(dx, dy))).toBe(false); // hacia la pared
        expect(puedeMoverse(mapa, a, dirDesdeVector(-dx, dy))).toBe(false); // de a hacia b, cortando la esquina
        expect(puedeMoverse(mapa, a, dirDesdeVector(-dx, 0))).toBe(true); // de a a la esquina, por la calle
        expect(mapa.celdas[indice(a.x, a.y, mapa.ancho)]).toBe(CELDA.calle);
        probadas++;
      }
    }
    expect(probadas).toBeGreaterThan(5);
  });

  it('las esquinas y las puertas no se amontonan', () => {
    for (const trazado of TRAZADOS) {
      const mapa = generarCiudad(crearRng(`separadas-${trazado}`).bifurcar('ciudad'), { ...OPCIONES_ARRABAL, trazado });
      const separadas = (lista: readonly Vec[]) => {
        for (let i = 0; i < lista.length; i++) {
          for (let j = i + 1; j < lista.length; j++) {
            const a = lista[i]!;
            const b = lista[j]!;
            expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))).toBeGreaterThanOrEqual(2 * ESCALA);
          }
        }
      };
      separadas(mapa.esquinas);
      separadas(mapa.puertas.map((p) => p.pos));
    }
  });
});
