import { EstadoOrden } from './OrdenServicio';

/**
 * ILA-0007 (EDU-0002) / CU-TAL-08 — Vincular los repuestos y servicios de la
 * orden con su comprobante de pago.
 */

/** Orden leída con bloqueo para vincularla. */
export interface OrdenParaVinculacion {
  id: number;
  nroOrden: string;
  estado: EstadoOrden;
  clienteId: number;
  /** Comprobante ya vinculado (null si aún no se vincula). */
  comprobanteId: number | null;
  /** Servicios de la proforma aprobada (tab_DP tipo SERVICIO; tab_DS no existe aún). */
  servicios: number;
  /** Repuestos imputados (tab_DOR, ILA-0005). */
  repuestos: number;
}

export interface MotivoNoVinculable {
  codigo: 'ORDEN-NO-FINALIZADA' | 'ORDEN-YA-VINCULADA' | 'ORDEN-SIN-PARTIDAS';
  mensaje: string;
}

/**
 * Precondiciones 2 y 3 de CU-TAL-08 y RN-TAL-16: la orden debe estar
 * estrictamente Finalizado, sin comprobante vinculado, y con al menos un
 * servicio y un repuesto registrados (flujo 2.a).
 */
export function motivoNoVinculable(o: OrdenParaVinculacion): MotivoNoVinculable | null {
  if (o.comprobanteId !== null) {
    return { codigo: 'ORDEN-YA-VINCULADA', mensaje: `La orden ${o.nroOrden} ya tiene un comprobante vinculado.` };
  }
  if (o.estado !== EstadoOrden.FINALIZADO) {
    return {
      codigo: 'ORDEN-NO-FINALIZADA',
      mensaje: `Solo las órdenes en estado Finalizado pueden vincularse a su comprobante (la orden ${o.nroOrden} no lo está).`,
    };
  }
  if (o.servicios === 0 || o.repuestos === 0) {
    return { codigo: 'ORDEN-SIN-PARTIDAS', mensaje: 'La orden debe contener al menos un servicio y un repuesto registrado.' };
  }
  return null;
}

/** Flujo 4.a de CU-TAL-08 y «Regla de Cierre Comercial» de ILA-0007. */
export const MENSAJE_PENDIENTE_FACTURACION =
  'Pendiente de Facturación: no existe comprobante electrónico emitido para esta orden. ' +
  'Emita el comprobante desde el módulo correspondiente antes de continuar.';
