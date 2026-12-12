import { describe, expect, it } from 'vitest';
import { DERIVA } from '@/sim/constantes';
import { avanzarDeriva } from '@/sim/deriva';
import { DERIVA_ESTABLE, type EstadoDeriva } from '@/sim/estado';

function correr(inicial: EstadoDeriva, mirados: boolean[]) {
  let d = inicial;
  const transiciones: string[] = [];
  for (const mirado of mirados) {
    const r = avanzarDeriva(d, mirado);
    d = r.estado;
    transiciones.push(r.transicion);
  }
  return { estado: d, transiciones };
}

describe('sim/deriva (máquina de estados)', () => {
  it('mientras se mira, no pasa nada', () => {
    const { estado, transiciones } = correr(DERIVA_ESTABLE, Array(50).fill(true));
    expect(estado).toEqual(DERIVA_ESTABLE);
    expect(transiciones.every((t) => t === 'nada')).toBe(true);
  });

  it('sin mirar: primero avisa, y recién después deriva (regla 5)', () => {
    const total = DERIVA.ticksAviso + DERIVA.ticksTemblor;
    const { transiciones } = correr(DERIVA_ESTABLE, Array(total).fill(false));
    const iAviso = transiciones.indexOf('aviso');
    const iDeriva = transiciones.indexOf('deriva');
    expect(iAviso).toBe(DERIVA.ticksAviso - 1);
    expect(iDeriva).toBe(total - 1);
    expect(iAviso).toBeLessThan(iDeriva);
    expect(transiciones.filter((t) => t === 'deriva')).toHaveLength(1);
  });

  it('nunca deriva sin haber avisado antes', () => {
    for (let n = 1; n < 60; n++) {
      const { transiciones } = correr(DERIVA_ESTABLE, Array(n).fill(false));
      const iDeriva = transiciones.indexOf('deriva');
      if (iDeriva === -1) continue;
      expect(transiciones.slice(0, iDeriva)).toContain('aviso');
    }
  });

  it('volver a mirar durante el temblor colapsa y cancela la deriva', () => {
    const mirados = [...Array(DERIVA.ticksAviso + 3).fill(false), true, ...Array(DERIVA.ticksTemblor + 5).fill(false)];
    const { transiciones } = correr(DERIVA_ESTABLE, mirados);
    expect(transiciones[DERIVA.ticksAviso + 3]).toBe('colapso');
    // Después del colapso vuelve a contar desde cero: avisa otra vez antes de derivar.
    const despues = transiciones.slice(DERIVA.ticksAviso + 4);
    expect(despues.indexOf('aviso')).toBe(DERIVA.ticksAviso - 1);
    expect(despues).not.toContain('deriva');
  });

  it('puede volver a derivar si sigue sin ser mirado', () => {
    const ciclo = DERIVA.ticksAviso + DERIVA.ticksTemblor;
    const { transiciones } = correr(DERIVA_ESTABLE, Array(ciclo * 3).fill(false));
    expect(transiciones.filter((t) => t === 'deriva')).toHaveLength(3);
  });
});
