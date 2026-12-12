/**
 * Corre el generador y la simulación sin pantalla sobre N semillas y reporta las que fallan.
 * Uso: npm run seeds -- --n 1000 [--desde 0] [--trazado damero|diagonales|irregular]
 *
 * Por cada semilla: genera la ciudad y la rutina (con sus verificaciones de forma) y juega una noche
 * con el seguidor automático. Falla si algo explota, si el objetivo se traba o si la partida
 * es trivial (alcanzado antes de moverse). Al final imprime estadísticas por trazado.
 */

import { semillaDesdeEntropia } from '../src/core/rng';
import { TRAZADOS, type Trazado } from '../src/gen/ciudad';
import { TICKS_POR_SEGUNDO } from '../src/sim/constantes';
import { crearEstado } from '../src/sim/estado';
import { inputDelSeguidor } from '../src/sim/seguidor';
import { paso } from '../src/sim/tick';

// En segundos de juego, pasados a ticks: una noche no dura más de 400 s, y alcanzar antes de 1 s es trivial.
const TICKS_MAXIMOS = 400 * TICKS_POR_SEGUNDO;
const TICKS_TRIVIALES = TICKS_POR_SEGUNDO;

interface Falla {
  readonly semilla: string;
  readonly motivo: string;
}

interface Resumen {
  partidas: number;
  alcanzadas: number;
  escapadas: number;
  ticks: number;
  derivas: number;
}

function argumento(nombre: string): string | undefined {
  const i = process.argv.indexOf(`--${nombre}`);
  return i === -1 ? undefined : process.argv[i + 1];
}

function entero(nombre: string, porDefecto: number): number {
  const texto = argumento(nombre);
  if (texto === undefined) return porDefecto;
  const valor = Number(texto);
  if (!Number.isInteger(valor) || valor < 0) throw new Error(`--${nombre} espera un entero no negativo`);
  return valor;
}

function jugar(semilla: string, resumen: Resumen): Falla[] {
  const fallas: Falla[] = [];
  let estado;
  try {
    estado = crearEstado(semilla);
  } catch (e) {
    return [{ semilla, motivo: `generación: ${(e as Error).message}` }];
  }
  let derivas = 0;
  for (let t = 0; t < TICKS_MAXIMOS && estado.fase === 'jugando'; t++) {
    estado = paso(estado, inputDelSeguidor(estado));
    for (const ev of estado.eventos) if (ev.tipo === 'deriva' && ev.que === 'objetivo') derivas++;
  }
  resumen.partidas++;
  resumen.ticks += estado.tick;
  resumen.derivas += derivas;
  if (estado.fase === 'jugando') fallas.push({ semilla, motivo: `el objetivo no terminó su rutina en ${TICKS_MAXIMOS} ticks` });
  if (estado.fase === 'alcanzado') {
    resumen.alcanzadas++;
    if (estado.tick <= TICKS_TRIVIALES) fallas.push({ semilla, motivo: `trivial: alcanzado en el tick ${estado.tick}` });
  }
  if (estado.fase === 'escapado') resumen.escapadas++;
  return fallas;
}

function principal(): void {
  const n = entero('n', 100);
  const desde = entero('desde', 0);
  const trazadoPedido = argumento('trazado') as Trazado | undefined;
  if (trazadoPedido !== undefined && !TRAZADOS.includes(trazadoPedido)) {
    throw new Error(`--trazado tiene que ser uno de: ${TRAZADOS.join(', ')}`);
  }

  const fallas: Falla[] = [];
  const resumenes = new Map<string, Resumen>();
  const inicio = performance.now();

  for (let i = 0; i < n; i++) {
    const semilla = semillaDesdeEntropia(desde + i);
    // El trazado lo elige la semilla; para forzarlo, se corre una partida por trazado pedido.
    const trazado = trazadoPedido ?? crearEstado(semilla).mapa.trazado;
    const resumen = resumenes.get(trazado) ?? { partidas: 0, alcanzadas: 0, escapadas: 0, ticks: 0, derivas: 0 };
    resumenes.set(trazado, resumen);
    fallas.push(...jugar(semilla, resumen));
  }

  const ms = Math.round(performance.now() - inicio);
  for (const f of fallas) console.log(`FALLA ${f.semilla}: ${f.motivo}`);
  for (const [trazado, r] of [...resumenes].sort()) {
    const pct = (x: number) => `${Math.round((100 * x) / Math.max(1, r.partidas))}%`;
    console.log(
      `${trazado.padEnd(11)} ${String(r.partidas).padStart(5)} partidas, alcanzadas ${pct(r.alcanzadas)}, escapadas ${pct(r.escapadas)}, ` +
        `${Math.round(r.ticks / Math.max(1, r.partidas))} ticks y ${(r.derivas / Math.max(1, r.partidas)).toFixed(1)} derivas por partida`,
    );
  }
  console.log(`${n} semillas verificadas en ${ms} ms, ${fallas.length} fallas.`);
  if (fallas.length > 0) process.exitCode = 1;
}

principal();
