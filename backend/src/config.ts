import * as dotenv from 'dotenv';

// Modo Prod (pnpm dev:prod) usa la base de producción; sin él, todo sigue como en local.
const modoProd = process.env.SIGER_MODO === 'prod';
const cargado = dotenv.config({ path: modoProd ? '.env.produccion' : '.env' });
if (modoProd && cargado.error) {
  throw new Error('Modo Prod: falta backend/.env.produccion. Créalo con los datos de la base de producción.');
}

function requerida(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) {
    throw new Error(`Falta la variable de entorno ${nombre}. Copie backend/.env.example como backend/.env`);
  }
  return valor;
}

export const config = {
  modoProd,
  puerto: Number(process.env.PORT ?? 3000),
  db: {
    host: process.env.DB_HOST ?? 'localhost',
    puerto: Number(process.env.DB_PORT ?? 5432),
    nombre: process.env.DB_NAME ?? 'db_siger',
    usuario: requerida('DB_USER'),
    contrasena: requerida('DB_PASSWORD'),
    // Neon exige SSL; Docker local no lo usa.
    ssl: process.env.DB_SSL === 'true',
  },
  jwt: {
    secreto: requerida('JWT_SECRET'),
    expiraEn: process.env.JWT_EXPIRES_IN ?? '8h',
  },
  corsOrigen: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  esProduccion: process.env.NODE_ENV === 'production',
  sunat: {
    modoSimulado: process.env.SUNAT_SIMULADO_MODO ?? 'NORMAL',
  },
  jobIntervaloMs: Number(process.env.JOB_INTERVALO_MS ?? 15000),
};
