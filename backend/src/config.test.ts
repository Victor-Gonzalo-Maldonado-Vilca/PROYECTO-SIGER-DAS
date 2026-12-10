import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const VARIABLES = ['SIGER_MODO', 'DB_HOST', 'DB_USER', 'DB_PASSWORD', 'JWT_SECRET', 'DB_SSL'];
const cwdOriginal = process.cwd();
const entornoOriginal = { ...process.env };
let dir: string;

// config.ts lee el archivo de entorno al importarse: cada caso parte de un directorio y un entorno limpios.
async function cargarConfig(modo?: string) {
  vi.resetModules();
  for (const v of VARIABLES) delete process.env[v];
  if (modo !== undefined) process.env.SIGER_MODO = modo;
  process.chdir(dir);
  return (await import('./config')).config;
}

const archivo = (nombre: string, host: string) =>
  writeFileSync(join(dir, nombre), `DB_HOST=${host}\nDB_USER=u\nDB_PASSWORD=p\nJWT_SECRET=s\n`);

describe('config: modo Dev y modo Prod', () => {
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'siger-config-'));
  });

  afterEach(() => {
    process.chdir(cwdOriginal);
    process.env = { ...entornoOriginal };
    rmSync(dir, { recursive: true, force: true });
  });

  it('sin SIGER_MODO lee .env, como siempre (modo Dev)', async () => {
    archivo('.env', 'docker-local');
    archivo('.env.produccion', 'neon');
    const config = await cargarConfig();
    expect(config.db.host).toBe('docker-local');
    expect(config.modoProd).toBe(false);
  });

  it('con SIGER_MODO=prod lee .env.produccion e ignora .env', async () => {
    archivo('.env', 'docker-local');
    archivo('.env.produccion', 'neon');
    const config = await cargarConfig('prod');
    expect(config.db.host).toBe('neon');
    expect(config.modoProd).toBe(true);
  });

  it('con SIGER_MODO=prod y sin .env.produccion se niega a arrancar', async () => {
    archivo('.env', 'docker-local');
    await expect(cargarConfig('prod')).rejects.toThrow(
      'Modo Prod: falta backend/.env.produccion. Créalo con los datos de la base de producción.',
    );
  });

  it('en modo Prod exige DB_HOST: no cae en silencio a localhost', async () => {
    writeFileSync(join(dir, '.env.produccion'), 'DB_USER=u\nDB_PASSWORD=p\nJWT_SECRET=s\n');
    await expect(cargarConfig('prod')).rejects.toThrow('Falta la variable de entorno DB_HOST');
  });

  it('en modo Prod el archivo manda sobre las variables ya exportadas en la terminal', async () => {
    archivo('.env.produccion', 'neon');
    await cargarConfig('prod');
    process.env.DB_HOST = 'docker-local';
    vi.resetModules();
    expect((await import('./config')).config.db.host).toBe('neon');
  });

  it('cualquier otro valor de SIGER_MODO se trata como modo Dev', async () => {
    archivo('.env', 'docker-local');
    archivo('.env.produccion', 'neon');
    const config = await cargarConfig('dev');
    expect(config.db.host).toBe('docker-local');
    expect(config.modoProd).toBe(false);
  });
});
