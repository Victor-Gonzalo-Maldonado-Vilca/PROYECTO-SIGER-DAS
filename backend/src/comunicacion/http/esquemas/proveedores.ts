import { z } from 'zod';
import { ErrorDominio } from '../../../dominio/compartido/errores';
import { errorProveedorInexistente } from '../../../dominio/proveedores/Proveedor';

// Solo forma y tipos; las reglas y sus MSG viven en el dominio.
const texto = z.string().nullish();
const numero = z.union([z.string(), z.number()]).nullish();
const cuerpo = z.object({
  nombre: texto,
  ruc: texto,
  direccion: texto,
  rubroId: numero,
  contacto: texto,
  telefono: texto,
  correo: texto,
  precioCosto: numero,
  precioVenta: numero,
  version: numero,
});

export function leerCuerpoProveedor(valor: unknown): z.infer<typeof cuerpo> {
  const resultado = cuerpo.safeParse(valor ?? {});
  if (!resultado.success) {
    const campo = resultado.error.issues[0]?.path.join('.') || undefined;
    throw new ErrorDominio('VAL-PROVEEDOR', 'El dato enviado no es válido.', campo);
  }
  return resultado.data;
}

// Entero positivo dentro del rango INTEGER de PostgreSQL.
const id = z.coerce.number().int().positive().max(2147483647);

export function leerIdProveedor(valor: unknown): number {
  const resultado = id.safeParse(valor);
  if (!resultado.success) throw errorProveedorInexistente();
  return resultado.data;
}
