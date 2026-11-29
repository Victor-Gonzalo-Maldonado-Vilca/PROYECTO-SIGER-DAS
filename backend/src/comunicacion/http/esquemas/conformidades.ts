import { z } from 'zod';
import { ErrorDominio } from '../../../dominio/compartido/errores';

// ILA-0075: id entero positivo dentro del rango INTEGER de PostgreSQL.
const idOrden = z.coerce.number().int().positive().max(2147483647);

export function leerIdOrden(valor: unknown): number {
  const resultado = idOrden.safeParse(valor);
  if (!resultado.success) throw new ErrorDominio('MSG-05', 'La orden de servicio no existe.', 'ordenId');
  return resultado.data;
}
