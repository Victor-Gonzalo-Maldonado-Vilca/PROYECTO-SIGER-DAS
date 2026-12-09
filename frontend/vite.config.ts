/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // El alias "@" apunta a src/, como esperan los componentes de shadcn.
  resolve: { alias: { '@': decodeURIComponent(new URL('./src', import.meta.url).pathname) } },
  // jsdom lets component tests run without a browser.
  test: { environment: 'jsdom', setupFiles: ['./src/pruebas/preparar.ts'] },
  server: {
    port: 5173,
    // En desarrollo, /api se redirige al backend (evita problemas de CORS).
    proxy: { '/api': 'http://localhost:3000' },
  },
});
