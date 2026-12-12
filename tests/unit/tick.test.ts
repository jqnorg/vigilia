import { describe, expect, it } from 'vitest';
import { ESCALA } from '@/core/escala';
import { distanciaPasos, type Dir8 } from '@/core/tipos';
import { DERIVA } from '@/sim/constantes';
import { crearEstado, type Estado } from '@/sim/estado';
import { Historia } from '@/sim/historia';
import { inputDelSeguidor } from '@/sim/seguidor';
import { INPUT_QUIETO, paso, type Input } from '@/sim/tick';

/** Hash FNV-1a del estado serializado, para comparar partidas enteras. */
export function hashEstado(estado: Estado): string {
  const texto = JSON.stringify(estado, (_clave, valor) => (valor instanceof Uint8Array ? Array.from(valor) : valor));
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16);
}

function inputsDePrueba(n: number): Input[] {
  const dirs: Array<Dir8 | null> = [0, 0, 1, 2, null, 6, 7, 4, 4, 3, null];
  return Array.from({ length: n }, (_, i) => ({ dir: dirs[i % dirs.length] as Dir8 | null }));
}

describe('sim/tick', () => {
  it('misma semilla y mismos inputs dan exactamente la misma partida', () => {
    const inputs = inputsDePrueba(300);
    let a = crearEstado('partida-1');
    let b = crearEstado('partida-1');
    for (const input of inputs) {
      a = paso(a, input);
      b = paso(b, input);
    }
    expect(hashEstado(a)).toBe(hashEstado(b));
    expect(a.tick).toBeGreaterThan(50);
    expect(a.tick).toBeLessThanOrEqual(300);
  });

  it('no modifica el estado anterior', () => {
    const inicial = crearEstado('inmutable');
    const hash = hashEstado(inicial);
    let e = inicial;
    for (let i = 0; i < 100; i++) e = paso(e, { dir: (i % 8) as Dir8 });
    expect(hashEstado(inicial)).toBe(hash);
  });

  it('el vigilante empieza viendo al objetivo, a unos pasos', () => {
    let conVista = 0;
    for (let i = 0; i < 30; i++) {
      const e = crearEstado(`inicio-${i}`);
      expect(distanciaPasos(e.vigilante.pos, e.objetivo.pos)).toBeGreaterThan(ESCALA);
      expect(distanciaPasos(e.vigilante.pos, e.objetivo.pos)).toBeLessThanOrEqual(18 * ESCALA);
      if (e.objetivo.visto) conVista++;
    }
    expect(conVista).toBeGreaterThanOrEqual(20);
  });

  it('el objetivo recorre su rutina y, si nadie lo mira, deriva y finalmente se escapa', () => {
    let escapados = 0;
    for (let s = 0; s < 10; s++) {
      let e = crearEstado(`rutina-sola-${s}`);
      let derivas = 0;
      let avisos = 0;
      // El vigilante se aleja para el otro lado y después se queda quieto: pierde al objetivo enseguida.
      const dirContraria = ((e.vigilante.dir + 4) % 8) as Dir8;
      for (let i = 0; i < 5000 * ESCALA && e.fase === 'jugando'; i++) {
        e = paso(e, i < 15 * ESCALA ? { dir: dirContraria } : INPUT_QUIETO);
        for (const ev of e.eventos) {
          if (ev.tipo === 'deriva' && ev.que === 'objetivo') {
            derivas++;
            expect(avisos).toBeGreaterThan(0);
          }
          if (ev.tipo === 'aviso' && ev.que === 'objetivo') avisos++;
        }
      }
      expect(e.fase).not.toBe('jugando');
      if (e.fase === 'escapado') {
        escapados++;
        expect(derivas).toBeGreaterThan(0);
        expect(e.objetivo.parada).toBe(e.objetivo.rutina.paradas.length - 1);
      }
    }
    expect(escapados).toBeGreaterThanOrEqual(5);
  });

  it('el seguidor automático alcanza al objetivo en la mayoría de las semillas', () => {
    let alcanzados = 0;
    const n = 20;
    for (let i = 0; i < n; i++) {
      let e = crearEstado(`seguidor-${i}`);
      for (let t = 0; t < 3000 * ESCALA && e.fase === 'jugando'; t++) e = paso(e, inputDelSeguidor(e));
      if (e.fase === 'alcanzado') alcanzados++;
    }
    expect(alcanzados).toBeGreaterThanOrEqual(n * 0.8);
  });

  it('el objetivo sólo deriva fuera del cono, y nunca a una celda iluminada', () => {
    let e = crearEstado('fuera-del-cono');
    const dirContraria = ((e.vigilante.dir + 4) % 8) as Dir8;
    e = paso(e, { dir: dirContraria });
    for (let i = 0; i < 400 * ESCALA && e.fase === 'jugando'; i++) {
      e = paso(e, INPUT_QUIETO);
      for (const ev of e.eventos) {
        if (ev.tipo === 'deriva' && ev.que === 'objetivo') {
          expect(e.luz[ev.a.y * e.mapa.ancho + ev.a.x]).toBe(0);
          expect(e.objetivo.visto).toBe(false);
        }
      }
    }
  });

  it('un estado terminado no cambia más', () => {
    let e = crearEstado('terminado');
    for (let t = 0; t < 3000 * ESCALA && e.fase === 'jugando'; t++) e = paso(e, inputDelSeguidor(e));
    expect(e.fase).not.toBe('jugando');
    const despues = paso(e, { dir: 0 });
    expect(despues).toBe(e);
  });

  it('el aviso llega antes que la deriva, en ticks, para el objetivo', () => {
    let e = crearEstado('aviso-primero');
    const dirContraria = ((e.vigilante.dir + 4) % 8) as Dir8;
    e = paso(e, { dir: dirContraria });
    let tickAviso = -1;
    for (let i = 0; i < 200 * ESCALA; i++) {
      e = paso(e, INPUT_QUIETO);
      for (const ev of e.eventos) {
        if (ev.tipo === 'aviso' && ev.que === 'objetivo' && tickAviso === -1) tickAviso = e.tick;
        if (ev.tipo === 'deriva' && ev.que === 'objetivo') {
          expect(tickAviso).toBeGreaterThan(0);
          expect(e.tick - tickAviso).toBe(DERIVA.ticksTemblor);
          return;
        }
      }
    }
    throw new Error('no derivó a tiempo');
  });
});

describe('sim/historia', () => {
  it('rebobinar devuelve exactamente el estado de ese tick', () => {
    const h = new Historia('historia-1', 50);
    const hashes: string[] = [hashEstado(h.actual)];
    for (const input of inputsDePrueba(40)) {
      h.avanzar(input);
      hashes.push(hashEstado(h.actual));
    }
    expect(h.rebobinable).toBe(40);
    h.rebobinar(15);
    expect(h.actual.tick).toBe(25);
    expect(hashEstado(h.actual)).toBe(hashes[25]);
    h.rebobinar(1000);
    expect(h.actual.tick).toBe(0);
    expect(hashEstado(h.actual)).toBe(hashes[0]);
  });

  it('la capacidad limita cuánto se puede rebobinar', () => {
    const h = new Historia('historia-2', 10);
    let suelto = crearEstado('historia-2');
    for (const input of inputsDePrueba(30)) {
      h.avanzar(input);
      suelto = paso(suelto, input);
    }
    expect(h.rebobinable).toBe(10);
    expect(hashEstado(h.actual)).toBe(hashEstado(suelto));
    h.rebobinar(10);
    expect(h.rebobinable).toBe(0);
  });

  it('reiniciar vuelve al tick cero con la misma semilla o con otra', () => {
    const h = new Historia('historia-3', 10);
    for (const input of inputsDePrueba(5)) h.avanzar(input);
    const inicial = hashEstado(crearEstado('historia-3'));
    expect(hashEstado(h.reiniciar())).toBe(inicial);
    expect(h.reiniciar('otra').semilla).toBe('otra');
  });
});
