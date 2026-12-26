import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // rutas relativas: sirve para itch.io, GitHub Pages y portales
  build: { chunkSizeWarningLimit: 900 },
});
