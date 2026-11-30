import { z } from 'zod';
import { ErrorDominio } from '../../../dominio/compartido/errores';
import { errorTipoInexistente } from '../../../dominio/finanzas/TipoTransaccionNegocio';

// Solo forma y tipos; las reglas y sus MSG viven en el dominio.
const texto = z.string().nullish();
const cuerpo = z.object({
  nombre: texto,
  descripcion: texto,
  estado: texto,
  motivo: texto,
  observaciones: texto,
  version: z.union([z.string(), z.number()]).nullish(),
});

export function leerCuerpoTipoTransaccion(valor: unknown): z.infer<typeof cuerpo> {
  const resultado = cuerpo.safeParse(valor ?? {});
  if (!resultado.success) {
    const campo = resultado.error.issues[0]?.path.join('.') || undefined;
    throw new ErrorDominio('VAL-TIPO', 'El dato enviado no es válido.', campo);
  }
  return resultado.data;
}

// Entero positivo dentro del rango INTEGER de PostgreSQL.
const id = z.coerce.number().int().positive().max(2147483647);

export function leerIdTipoTransaccion(valor: unknown): number {
  const resultado = id.safeParse(valor);
  if (!resultado.success) throw errorTipoInexistente();
  return resultado.data;
}
