import { defineConfig } from 'vitest/config';

// `pnpm test` ejecuta solo las pruebas unitarias (no necesitan base de datos).
// `pnpm test:integracion` ejecuta las que usan PostgreSQL (docker compose up -d).
const integracion = process.env.SIGER_INTEGRACION === '1';

// Las pruebas de integración crean y borran datos: nunca contra la base de producción.
if (integracion && process.env.SIGER_MODO === 'prod') {
  throw new Error('Las pruebas de integración no corren en modo Prod (SIGER_MODO=prod): usan la base de Docker.');
}

export default defineConfig({
  test: {
    include: integracion ? ['src/**/*.integracion.test.ts'] : ['src/**/*.test.ts'],
    exclude: integracion ? [] : ['src/**/*.integracion.test.ts', 'node_modules/**'],
    fileParallelism: false,
  },
});
