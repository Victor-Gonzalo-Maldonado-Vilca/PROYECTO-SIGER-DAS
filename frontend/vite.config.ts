/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // jsdom lets component tests run without a browser.
  test: { environment: 'jsdom' },
  server: {
    port: 5173,
    // En desarrollo, /api se redirige al backend (evita problemas de CORS).
    proxy: { '/api': 'http://localhost:3000' },
  },
});
