import { afterEach, describe, expect, it, vi } from 'vitest';

// config.ts lee el entorno al importarse: cada caso recarga los módulos con su propio entorno.
async function fuenteCon(dbSsl?: string) {
  vi.resetModules();
  vi.stubEnv('DB_USER', 'u');
  vi.stubEnv('DB_PASSWORD', 'p');
  vi.stubEnv('JWT_SECRET', 's');
  if (dbSsl === undefined) vi.stubEnv('DB_SSL', '');
  else vi.stubEnv('DB_SSL', dbSsl);
  const { crearFuenteDatos } = await import('./fuenteDatos');
  return crearFuenteDatos();
}

describe('crearFuenteDatos', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('usa SSL con verificación de certificado cuando DB_SSL=true (Neon)', async () => {
    const ds = await fuenteCon('true');
    expect((ds.options as { ssl?: unknown }).ssl).toEqual({ rejectUnauthorized: true });
  });

  it('no usa SSL si DB_SSL no está definida (entorno local con Docker)', async () => {
    const ds = await fuenteCon();
    expect((ds.options as { ssl?: unknown }).ssl).toBe(false);
  });

  it('no usa SSL con cualquier otro valor de DB_SSL', async () => {
    const ds = await fuenteCon('false');
    expect((ds.options as { ssl?: unknown }).ssl).toBe(false);
  });
});
