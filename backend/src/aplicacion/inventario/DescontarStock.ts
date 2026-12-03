import { ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import { calcularSemaforo, type NivelSemaforo } from '../../dominio/inventario/Inventario';
import type { NotificacionStock } from '../../dominio/inventario/AlertasStock';
import type { RepositorioInventario } from '../../dominio/inventario/repositorios';
import { evaluarAlertaStock } from './EvaluarAlertaStock';

export interface SolicitudDescuento {
  productoId: number;
  cantidad: number;
  usuarioId: number;
  /** Orden de servicio que consume el repuesto (CU-TAL-09 paso 5). */
  orden: { id: number; nroOrden: string };
}

export interface ResultadoDescuento {
  productoId: number;
  codigo: string;
  nombre: string;
  /** Precio de venta vigente al momento del descuento. */
  precioVenta: number;
  stockActual: number;
  semaforo: NivelSemaforo;
  umbral: number | null;
  /** MSG-136 o MSG-174 si el movimiento generó o resolvió una alerta. */
  notificacion?: NotificacionStock | null;
}

/**
 * CU-TAL-09 — Validar disponibilidad y descontar stock atómico (RNF-0008).
 * Operación de GestorInventario (MOD-03): la Vista Lógica §8.3 exige que toda
 * salida de inventario, desde el taller o desde ventas, pase por él.
 *
 * Se ejecuta DENTRO de la transacción del caso de uso que la invoca (CU-TAL-05),
 * así el descuento y el detalle de la orden se confirman o se revierten juntos
 * (RN-TAL-19).
 *  2.  Bloqueo de fila del producto (SELECT ... FOR UPDATE).
 *  3.  Stock disponible >= cantidad requerida; si no, flujo 3.a: error y ROLLBACK
 *      de toda la transacción, indicando la cantidad disponible.
 *  4.  UPDATE del stock.
 *  5.  Salida en Tab_movimiento_producto vinculada a la orden.
 * Flujo 2.a (bloqueo ocupado): PostgreSQL espera a que la otra transacción termine;
 * no hace falta reintentar.
 */
/**
 * CU-TAL-06 paso 7 / RN-TAL-12 — Restituir al almacén unidades retiradas de una
 * orden: UPDATE del stock y ENTRADA en el kardex vinculada a la orden, dentro de
 * la transacción del caso de uso que la invoca. También pasa por GestorInventario
 * (Vista Lógica §8.3).
 */
export async function restituirStock(inventario: RepositorioInventario, s: SolicitudDescuento): Promise<ResultadoDescuento> {
  const producto = await inventario.bloquearProducto(s.productoId);
  if (!producto) {
    throw new ErrorDominio('VAL-REPUESTOS', 'El repuesto seleccionado no existe.', `producto-${s.productoId}`);
  }
  const stock = producto.stockActual + s.cantidad;
  await inventario.fijarStock(producto.id, stock);
  await inventario.registrarMovimiento({
    productoId: producto.id,
    tipo: 'ENTRADA',
    cantidad: s.cantidad,
    stockResultante: stock,
    ordenId: s.orden.id,
    observacion: `Devolución de la orden ${s.orden.nroOrden}`,
    usuarioId: s.usuarioId,
  });
  const notificacion = await evaluarAlertaStock(inventario, producto, stock);
  return {
    productoId: producto.id,
    codigo: producto.codigo,
    nombre: producto.nombre,
    precioVenta: producto.precioVenta,
    stockActual: stock,
    semaforo: calcularSemaforo(stock, producto.umbral),
    umbral: producto.umbral,
    notificacion,
  };
}

export async function descontarStock(inventario: RepositorioInventario, s: SolicitudDescuento): Promise<ResultadoDescuento> {
  const producto = await inventario.bloquearProducto(s.productoId);
  if (!producto) {
    throw new ErrorDominio('VAL-REPUESTOS', 'El repuesto seleccionado no existe.', `producto-${s.productoId}`);
  }
  if (s.cantidad > producto.stockActual) {
    throw new ErrorConflicto(
      'STOCK-INSUFICIENTE',
      `Stock insuficiente de ${producto.nombre}: se solicitan ${s.cantidad} y hay ${producto.stockActual} disponibles.`,
      `producto-${producto.id}`,
    );
  }

  const stock = producto.stockActual - s.cantidad;
  await inventario.fijarStock(producto.id, stock);
  await inventario.registrarMovimiento({
    productoId: producto.id,
    tipo: 'SALIDA',
    cantidad: s.cantidad,
    stockResultante: stock,
    ordenId: s.orden.id,
    observacion: `Repuesto imputado a la orden ${s.orden.nroOrden}`,
    usuarioId: s.usuarioId,
  });

  const notificacion = await evaluarAlertaStock(inventario, producto, stock);
  return {
    productoId: producto.id,
    codigo: producto.codigo,
    nombre: producto.nombre,
    precioVenta: producto.precioVenta,
    stockActual: stock,
    semaforo: calcularSemaforo(stock, producto.umbral),
    umbral: producto.umbral,
    notificacion,
  };
}
