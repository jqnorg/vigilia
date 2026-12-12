import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

// Las pruebas unitarias corren en Node: si algo de sim/ o gen/ toca el DOM, acá falla.
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
  },
});
