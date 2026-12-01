import { z } from 'zod';
import { ErrorDominio } from '../../../dominio/compartido/errores';
import { errorGastoInexistente } from '../../../dominio/finanzas/GastoOperativo';

// Solo forma y tipos; las reglas y sus MSG viven en el dominio.
const numero = z.union([z.string(), z.number()]).nullish();
const cuerpo = z.object({
  concepto: z.string().nullish(),
  monto: numero,
  fecha: z.string().nullish(),
  categoriaId: numero,
  areaId: numero,
  version: numero,
});

export function leerCuerpoGasto(valor: unknown): z.infer<typeof cuerpo> {
  const resultado = cuerpo.safeParse(valor ?? {});
  if (!resultado.success) {
    const campo = resultado.error.issues[0]?.path.join('.') || undefined;
    throw new ErrorDominio('VAL-GASTO', 'El dato enviado no es válido.', campo);
  }
  return resultado.data;
}

// Entero positivo dentro del rango INTEGER de PostgreSQL.
const id = z.coerce.number().int().positive().max(2147483647);

export function leerIdGasto(valor: unknown): number {
  const resultado = id.safeParse(valor);
  if (!resultado.success) throw errorGastoInexistente();
  return resultado.data;
}
