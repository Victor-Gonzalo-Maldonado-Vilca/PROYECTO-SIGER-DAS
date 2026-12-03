import { ErrorConflicto, ErrorDominio } from '../compartido/errores';
import { EstadoOrden } from './OrdenServicio';

/** SEL-03 Motivo de eliminación (ILA-0004). */
export const MOTIVOS_ELIMINACION = {
  REGISTRO_DUPLICADO: 'Registro duplicado',
  ERROR_DE_REGISTRO: 'Error de registro',
  CLIENTE_DESISTIO: 'El cliente desistió del servicio',
  OTRO: 'Otro',
} as const;
export type MotivoEliminacion = keyof typeof MOTIVOS_ELIMINACION;

export const MSG_31 = 'Orden de Servicio no encontrada';
export const MSG_32 = 'Motivo de Eliminación no seleccionado';
export const MSG_33 = 'Estado de Orden no permite eliminación';
export const MSG_34 = 'Orden con Firmas o Movimientos Asociados';
export const MSG_39 = 'No se encontraron órdenes de servicio con el criterio ingresado.';

export interface OrdenParaEliminacion {
  id: number;
  nroOrden: string;
  estado: EstadoOrden;
  cliente: string;
  placa: string | null;
  conformidades: number;
  repuestos: number;
  proformas: number;
  comprobanteId: number | null;
}

export function validarMotivoEliminacion(valor: unknown): MotivoEliminacion {
  if (typeof valor !== 'string' || !(valor in MOTIVOS_ELIMINACION)) {
    throw new ErrorDominio('MSG-32', MSG_32, 'motivo');
  }
  return valor as MotivoEliminacion;
}

/** Precondición de ILA-0004: solo «Recepcionado» y sin firmas ni movimientos asociados. */
export function verificarEliminable(orden: OrdenParaEliminacion): void {
  if (orden.estado !== EstadoOrden.RECEPCIONADO) throw new ErrorConflicto('MSG-33', MSG_33);
  if (orden.conformidades > 0 || orden.repuestos > 0 || orden.proformas > 0 || orden.comprobanteId !== null) {
    throw new ErrorConflicto('MSG-34', MSG_34);
  }
}
