import { z } from 'zod';
import { ErrorDominio } from '../../../dominio/compartido/errores';

// Solo forma y tipos; las reglas y sus textos viven en el dominio.
const cuerpo = z.object({
  tipoPeriodo: z.string().nullish(),
  desde: z.string().nullish(),
  hasta: z.string().nullish(),
  areaId: z.union([z.string(), z.number()]).nullish(),
  motivo: z.string().nullish(),
});

// Entero positivo dentro del rango INTEGER de PostgreSQL.
const id = z.coerce.number().int().positive().max(2147483647);

/** Un id mal formado se trata como reporte inexistente. */
export function leerIdReporte(valor: unknown): number {
  const resultado = id.safeParse(valor);
  return resultado.success ? resultado.data : 0;
}

export function leerCuerpoReporte(valor: unknown): z.infer<typeof cuerpo> {
  const resultado = cuerpo.safeParse(valor ?? {});
  if (!resultado.success) {
    const campo = resultado.error.issues[0]?.path.join('.') || undefined;
    throw new ErrorDominio('VAL-REPORTE', 'El dato enviado no es válido.', campo);
  }
  return resultado.data;
}
