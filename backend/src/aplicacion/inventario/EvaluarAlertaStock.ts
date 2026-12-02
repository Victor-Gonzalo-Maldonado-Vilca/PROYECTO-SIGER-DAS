import {
  decidirAlerta,
  mensajeAlertaResuelta,
  mensajeStockMinimo,
  type NotificacionStock,
} from '../../dominio/inventario/AlertasStock';
import type { RepositorioInventario } from '../../dominio/inventario/repositorios';

/**
 * ILA-0050 / ILA-0052: tras fijar el stock (con el producto bloqueado) genera o resuelve la alerta,
 * en la misma transacción del movimiento. Devuelve la notificación (MSG-136 o MSG-174) si hubo cambio.
 */
export async function evaluarAlertaStock(
  inventario: RepositorioInventario,
  producto: { id: number; nombre: string; umbral: number | null },
  stock: number,
): Promise<NotificacionStock | null> {
  if (producto.umbral == null) return null;
  const decision = decidirAlerta(stock, producto.umbral, await inventario.hayAlertaActiva(producto.id));
  if (decision === 'GENERAR') {
    await inventario.generarAlerta(producto.id, stock, producto.umbral);
    return mensajeStockMinimo(producto.nombre);
  }
  if (decision === 'RESOLVER') {
    await inventario.resolverAlerta(producto.id);
    return mensajeAlertaResuelta(producto.nombre);
  }
  return null;
}
