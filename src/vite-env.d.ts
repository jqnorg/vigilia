/// <reference types="vite/client" />

/** Gancho de desarrollo para las pruebas de Playwright. No existe en producción. */
interface GanchoVigilia {
  readonly semilla: string;
  /** Un resumen serializable del estado actual. */
  readonly resumen: () => {
    tick: number;
    fase: string;
    trazado: string;
    vigilante: { x: number; y: number; dir: number };
    objetivo: { x: number; y: number; visto: boolean; temblando: boolean };
  };
}

interface Window {
  __vigilia?: GanchoVigilia;
}
