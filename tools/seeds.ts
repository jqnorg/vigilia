/**
 * Corre el generador sin pantalla sobre N semillas y reporta las que fallan.
 * Uso: npm run seeds -- --n 1000 [--desde 0]
 *
 * Cada capa agrega sus verificaciones a `verificarSemilla`. Hoy sólo existe el RNG.
 */

import { crearRng, semillaDesdeEntropia } from '../src/core/rng';

interface Falla {
  readonly semilla: string;
  readonly motivo: string;
}

function argumento(nombre: string, porDefecto: number): number {
  const i = process.argv.indexOf(`--${nombre}`);
  if (i === -1) return porDefecto;
  const valor = Number(process.argv[i + 1]);
  if (!Number.isInteger(valor) || valor < 0) {
    throw new Error(`--${nombre} espera un entero no negativo`);
  }
  return valor;
}

function verificarSemilla(semilla: string): Falla[] {
  const fallas: Falla[] = [];
  const rng = crearRng(semilla);
  const x = rng.bifurcar('verificacion').siguiente();
  if (!(x >= 0 && x < 1)) fallas.push({ semilla, motivo: `rng fuera de rango: ${x}` });
  return fallas;
}

function principal(): void {
  const n = argumento('n', 100);
  const desde = argumento('desde', 0);
  const fallas: Falla[] = [];
  const inicio = performance.now();

  for (let i = 0; i < n; i++) {
    fallas.push(...verificarSemilla(semillaDesdeEntropia(desde + i)));
  }

  const ms = Math.round(performance.now() - inicio);
  for (const f of fallas) console.log(`FALLA ${f.semilla}: ${f.motivo}`);
  console.log(`${n} semillas verificadas en ${ms} ms, ${fallas.length} fallas.`);
  if (fallas.length > 0) process.exitCode = 1;
}

principal();
