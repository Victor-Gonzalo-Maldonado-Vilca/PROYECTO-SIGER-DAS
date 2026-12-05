/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // jsdom lets component tests run without a browser.
  test: { environment: 'jsdom' },
  server: {
    port: 5173,
    // En desarrollo, /api se redirige al backend (evita problemas de CORS).
    proxy: { '/api': 'http://localhost:3000' },
  },
});
