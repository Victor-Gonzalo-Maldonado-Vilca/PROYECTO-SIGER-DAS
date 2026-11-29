import { ErrorDominio } from '../compartido/errores';
import { validarCantidad } from '../inventario/Inventario';
import { EstadoOrden } from './OrdenServicio';

/**
 * ILA-0005 (EDU-0002) — Repuestos de la orden de servicio.
 * Vista Lógica: OrdenServicio ◆— 0..* DetalleOrdenRepuesto (tab_DOR), que
 * «descuenta» Producto de MOD-03 (Tabla 16).
 */

/**
 * RN-TAL-10 y restricción de la Tabla 19 de la Vista Lógica
 * («no se asignan repuestos a órdenes concluidas o canceladas»):
 * solo las órdenes Recepcionado o En Proceso reciben repuestos.
 */
export const ESTADOS_ADMITEN_REPUESTOS: EstadoOrden[] = [EstadoOrden.RECEPCIONADO, EstadoOrden.EN_PROCESO];

export function admiteRepuestos(estado: EstadoOrden): boolean {
  return ESTADOS_ADMITEN_REPUESTOS.includes(estado);
}

/** Renglón de la grilla temporal TBL-02 que se envía con BTN-13 Guardar repuestos. */
export interface ItemImputacion {
  productoId: number;
  cantidad: number;
}

export const MAX_ITEMS_POR_IMPUTACION = 50;

/**
 * Pasos 3 a 5 de CU-TAL-05: repuesto seleccionado (SEL-05), cantidad entera
 * positiva (INP-09) y sin repetir el mismo repuesto en la grilla (flujo 5.a).
 */
export function validarItemsImputacion(entrada: unknown): ItemImputacion[] {
  if (!Array.isArray(entrada) || entrada.length === 0) {
    throw new ErrorDominio('VAL-REPUESTOS', 'Agregue al menos un repuesto a la grilla antes de guardar.', 'items');
  }
  if (entrada.length > MAX_ITEMS_POR_IMPUTACION) {
    throw new ErrorDominio(
      'VAL-REPUESTOS',
      `Se pueden guardar como máximo ${MAX_ITEMS_POR_IMPUTACION} repuestos a la vez.`,
      'items',
    );
  }
  const vistos = new Set<number>();
  return entrada.map((bruto) => {
    const item = (bruto ?? {}) as Record<string, unknown>;
    const productoId = Number(item.productoId);
    if (!Number.isInteger(productoId) || productoId <= 0) {
      throw new ErrorDominio('VAL-REPUESTOS', 'Seleccione el repuesto.', 'productoId');
    }
    if (vistos.has(productoId)) {
      throw new ErrorDominio(
        'REPUESTO-DUPLICADO',
        'El repuesto ya está en la grilla. Modifique la cantidad en su fila.',
        `producto-${productoId}`,
      );
    }
    vistos.add(productoId);
    return { productoId, cantidad: validarCantidad(item.cantidad, `producto-${productoId}`) };
  });
}

/** Redondeo a céntimos para los importes (precio × cantidad). */
export const aCentimos = (monto: number) => Math.round(monto * 100) / 100;
