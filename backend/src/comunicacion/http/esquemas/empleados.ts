import { z } from 'zod';
import { errorEmpleadoNoEncontrado } from '../../../dominio/personal/Empleado';
import { errorSueldoInexistente } from '../../../dominio/personal/Sueldo';
import { errorCuentaInexistente } from '../../../dominio/seguridad/Cuenta';
import { errorPerfilInexistente } from '../../../dominio/seguridad/Perfil';

// MOD-07: id entero positivo dentro del rango INTEGER de PostgreSQL.
const idEmpleado = z.coerce.number().int().positive().max(2147483647);

export function leerIdEmpleado(valor: unknown): number {
  const resultado = idEmpleado.safeParse(valor);
  if (!resultado.success) throw errorEmpleadoNoEncontrado();
  return resultado.data;
}

// ILA-0046 / ILA-0047: un id imposible equivale a un sueldo que ya no existe (MSG-115 o MSG-127).
export function leerIdSueldo(valor: unknown, error: () => Error = errorSueldoInexistente): number {
  const resultado = idEmpleado.safeParse(valor);
  if (!resultado.success) throw error();
  return resultado.data;
}

// ILA-0069 / ILA-0070: id de cuenta (MOD-01).
export function leerIdCuenta(valor: unknown): number {
  const resultado = idEmpleado.safeParse(valor);
  if (!resultado.success) throw errorCuentaInexistente();
  return resultado.data;
}

// ILA-0033 / ILA-0034: id de perfil de permisos (MOD-01).
export function leerIdPerfil(valor: unknown): number {
  const resultado = idEmpleado.safeParse(valor);
  if (!resultado.success) throw errorPerfilInexistente();
  return resultado.data;
}

// ILA-0028: ?q ausente lista todo; si viene repetido se toma el primero.
export function leerCriterio(valor: unknown): string | undefined {
  const primero = Array.isArray(valor) ? valor[0] : valor;
  return typeof primero === 'string' ? primero : undefined;
}
