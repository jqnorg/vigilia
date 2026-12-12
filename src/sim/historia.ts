/**
 * La historia de una noche: los últimos estados, para rebobinar y deshacer (regla 8).
 * Como `paso` es puro y los estados no se modifican, guardar referencias alcanza.
 */

import { crearEstado, type Estado } from '@/sim/estado';
import { TICKS_DE_HISTORIA } from '@/sim/constantes';
import { paso, type Input } from '@/sim/tick';

export class Historia {
  private estados: Estado[];

  constructor(semilla: string, private readonly capacidad: number = TICKS_DE_HISTORIA) {
    this.estados = [crearEstado(semilla)];
  }

  get actual(): Estado {
    return this.estados[this.estados.length - 1] as Estado;
  }

  /** El estado anterior al actual, para interpolar en el render. */
  get anterior(): Estado {
    return this.estados[Math.max(0, this.estados.length - 2)] as Estado;
  }

  get semilla(): string {
    return this.actual.semilla;
  }

  /** Cuántos ticks se pueden rebobinar ahora. */
  get rebobinable(): number {
    return this.estados.length - 1;
  }

  avanzar(input: Input): Estado {
    const siguiente = paso(this.actual, input);
    this.estados.push(siguiente);
    if (this.estados.length > this.capacidad + 1) this.estados.shift();
    return siguiente;
  }

  /** Vuelve `ticks` ticks atrás (o hasta donde haya historia). Devuelve el estado al que se volvió. */
  rebobinar(ticks: number): Estado {
    const quitar = Math.min(ticks, this.rebobinable);
    this.estados.length -= quitar;
    return this.actual;
  }

  /** Empieza la noche de nuevo, con la misma semilla o con otra. */
  reiniciar(semilla: string = this.semilla): Estado {
    this.estados = [crearEstado(semilla)];
    return this.actual;
  }
}
