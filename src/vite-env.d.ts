/// <reference types="vite/client" />

/** Gancho de desarrollo para las pruebas de Playwright. No existe en producción. */
interface GanchoVigilia {
  readonly semilla: string;
}

interface Window {
  __vigilia?: GanchoVigilia;
}
