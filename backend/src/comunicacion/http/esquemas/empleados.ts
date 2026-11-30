import { z } from 'zod';
import { errorEmpleadoNoEncontrado } from '../../../dominio/personal/Empleado';

// MOD-07: id entero positivo dentro del rango INTEGER de PostgreSQL.
const idEmpleado = z.coerce.number().int().positive().max(2147483647);

export function leerIdEmpleado(valor: unknown): number {
  const resultado = idEmpleado.safeParse(valor);
  if (!resultado.success) throw errorEmpleadoNoEncontrado();
  return resultado.data;
}

// ILA-0028: ?q ausente lista todo; si viene repetido se toma el primero.
export function leerCriterio(valor: unknown): string | undefined {
  const primero = Array.isArray(valor) ? valor[0] : valor;
  return typeof primero === 'string' ? primero : undefined;
}
