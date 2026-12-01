import { z } from 'zod';
import { ErrorDominio } from '../../../dominio/compartido/errores';

// Solo forma y tipos; las reglas y sus textos viven en el dominio.
const cuerpo = z.object({
  tipoPeriodo: z.string().nullish(),
  desde: z.string().nullish(),
  hasta: z.string().nullish(),
  areaId: z.union([z.string(), z.number()]).nullish(),
});

export function leerCuerpoReporte(valor: unknown): z.infer<typeof cuerpo> {
  const resultado = cuerpo.safeParse(valor ?? {});
  if (!resultado.success) {
    const campo = resultado.error.issues[0]?.path.join('.') || undefined;
    throw new ErrorDominio('VAL-REPORTE', 'El dato enviado no es válido.', campo);
  }
  return resultado.data;
}
