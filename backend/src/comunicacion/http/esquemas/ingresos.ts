import { z } from 'zod';
import { ErrorDominio } from '../../../dominio/compartido/errores';

// Solo forma y tipos; las reglas y sus textos viven en el dominio.
const numero = z.union([z.string(), z.number()]).nullish();
const cuerpo = z.object({
  areaId: numero,
  empleadoId: numero,
  monto: numero,
  concepto: z.string().nullish(),
  fecha: z.string().nullish(),
  motivo: z.string().nullish(),
});

export function leerCuerpoIngreso(valor: unknown): z.infer<typeof cuerpo> {
  const resultado = cuerpo.safeParse(valor ?? {});
  if (!resultado.success) {
    const campo = resultado.error.issues[0]?.path.join('.') || undefined;
    throw new ErrorDominio('VAL-INGRESO', 'El dato enviado no es válido.', campo);
  }
  return resultado.data;
}

// Entero positivo dentro del rango INTEGER de PostgreSQL.
const id = z.coerce.number().int().positive().max(2147483647);

export function leerIdIngreso(valor: unknown): number {
  const resultado = id.safeParse(valor);
  if (!resultado.success) throw new ErrorDominio('LBL-27', 'El ingreso seleccionado ya no existe en el sistema.');
  return resultado.data;
}
