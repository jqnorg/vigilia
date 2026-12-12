import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  // Phaser solo pesa más de 1 MB minificado; el aviso por defecto (500 kB) no aporta nada.
  build: { target: 'es2022', sourcemap: true, chunkSizeWarningLimit: 2000 },
});
