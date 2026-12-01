import { ErrorDominio } from '../compartido/errores';

/** Venta de repuestos (TransaccionFacturable, D4): salida de almacén a un cliente con precio. */
export type EstadoVentaRepuesto = 'CONFIRMADA' | 'COMPROBANTE_EMITIDO';

export interface LineaVentaRepuesto {
  productoId: number;
  cantidad: number;
}

export interface DetalleVentaRepuesto {
  productoId: number;
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface NuevaVentaRepuesto {
  clienteId: number;
  usuarioId: number;
  total: number;
  detalle: DetalleVentaRepuesto[];
}

export const MAX_LINEAS_VENTA_REPUESTO = 50;

const redondear = (n: number) => Math.round(n * 100) / 100;

export function subtotalLinea(precioUnitario: number, cantidad: number): number {
  return redondear(precioUnitario * cantidad);
}

export function totalVenta(detalle: Array<{ subtotal: number }>): number {
  return redondear(detalle.reduce((suma, d) => suma + d.subtotal, 0));
}

/** Forma de la entrada: cliente y al menos un producto distinto con cantidad entera positiva. */
export function validarLineasVenta(entrada: Record<string, unknown>): { clienteId: number; lineas: LineaVentaRepuesto[] } {
  const clienteId = Number(entrada.clienteId);
  if (!Number.isInteger(clienteId) || clienteId <= 0) {
    throw new ErrorDominio('VAL-VENTA-REPUESTO', 'Seleccione el cliente de la venta.', 'clienteId');
  }
  const crudas = entrada.items;
  if (!Array.isArray(crudas) || crudas.length === 0 || crudas.length > MAX_LINEAS_VENTA_REPUESTO) {
    throw new ErrorDominio('VAL-VENTA-REPUESTO', 'Agregue al menos un repuesto a la venta.', 'items');
  }
  const vistos = new Set<number>();
  const lineas = crudas.map((c: Record<string, unknown>) => {
    const productoId = Number(c?.productoId);
    const cantidad = Number(c?.cantidad);
    if (!Number.isInteger(productoId) || productoId <= 0) {
      throw new ErrorDominio('VAL-VENTA-REPUESTO', 'Seleccione el repuesto de cada línea.', 'items');
    }
    if (!Number.isInteger(cantidad) || cantidad <= 0 || cantidad > 100000) {
      throw new ErrorDominio('VAL-VENTA-REPUESTO', 'La cantidad debe ser un número entero mayor que cero.', 'items');
    }
    if (vistos.has(productoId)) {
      throw new ErrorDominio('VAL-VENTA-REPUESTO', 'Un repuesto no puede repetirse en la misma venta.', 'items');
    }
    vistos.add(productoId);
    return { productoId, cantidad };
  });
  return { clienteId, lineas };
}
