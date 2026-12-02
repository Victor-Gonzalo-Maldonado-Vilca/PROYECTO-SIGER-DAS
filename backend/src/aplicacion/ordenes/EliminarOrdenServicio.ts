import { ErrorDominio } from '../../dominio/compartido/errores';
import {
  MOTIVOS_ELIMINACION,
  MSG_31,
  verificarEliminable,
  validarMotivoEliminacion,
  type OrdenParaEliminacion,
} from '../../dominio/ordenes/EliminacionOrden';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

const MSG_ELIMINADA = 'Orden de servicio eliminada correctamente';

export interface ConfirmacionEliminarOrden {
  ordenId: number;
  nroOrden: string;
  /** LBL-03: resumen de la orden seleccionada. */
  resumen: string;
  /** LBL-04 */
  advertencia: string;
  /** SEL-03 */
  motivos: Array<{ codigo: string; etiqueta: string }>;
}

/**
 * ILA-0004 — Eliminar órdenes de servicio (INT-004, MOD-02).
 * `verificar` cubre los pasos 3 y 5 (LBL-03 y LBL-04; MSG-33 y MSG-34 bloquean antes de pedir
 * confirmación) y `ejecutar` los pasos 6 y 7: valida motivo, hace el DELETE físico y deja la
 * auditoría con el motivo, todo en una transacción.
 */
export class EliminarOrdenServicio {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async verificar(ordenId: number, usuarioSesion: UsuarioAutenticado | undefined): Promise<ConfirmacionEliminarOrden> {
    autorizar(usuarioSesion, Modulos.ORDENES_SERVICIO);
    return this.uow.ejecutar(async (r) => {
      const orden = cargar(await r.ordenes.bloquearParaEliminacion(ordenId));
      verificarEliminable(orden);
      return {
        ordenId: orden.id,
        nroOrden: orden.nroOrden,
        resumen: `${orden.nroOrden} · ${orden.cliente} · placa ${orden.placa ?? 'sin placa'}`,
        advertencia: `¿Está seguro de que desea eliminar la orden de servicio ${orden.nroOrden}? Esta operación no puede revertirse.`,
        motivos: Object.entries(MOTIVOS_ELIMINACION).map(([codigo, etiqueta]) => ({ codigo, etiqueta })),
      };
    });
  }

  async ejecutar(
    ordenId: number,
    entrada: { motivo?: unknown; observaciones?: unknown },
    usuarioSesion: UsuarioAutenticado | undefined,
  ): Promise<{ codigo: 'LBL-01'; mensaje: string; nroOrden: string }> {
    const usuario = autorizar(usuarioSesion, Modulos.ORDENES_SERVICIO);

    return this.uow.ejecutar(async (r) => {
      const orden = cargar(await r.ordenes.bloquearParaEliminacion(ordenId));
      // Paso 6: primero existencia (MSG-31), luego motivo (MSG-32)
      const motivo = validarMotivoEliminacion(entrada.motivo);
      verificarEliminable(orden);
      const observaciones = typeof entrada.observaciones === 'string' ? entrada.observaciones.trim().slice(0, 300) : '';
      await r.ordenes.eliminar(orden.id);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ELIMINAR_ORDEN_SERVICIO',
        entidad: 'Tab_orden_servicio',
        entidadId: orden.id,
        motivo: MOTIVOS_ELIMINACION[motivo],
        detalle: { ilacion: 'ILA-0004', nroOrden: orden.nroOrden, cliente: orden.cliente, placa: orden.placa, observaciones },
      });
      return { codigo: 'LBL-01', mensaje: MSG_ELIMINADA, nroOrden: orden.nroOrden };
    });
  }
}

function cargar(orden: OrdenParaEliminacion | null): OrdenParaEliminacion {
  if (!orden) throw new ErrorDominio('MSG-31', MSG_31);
  return orden;
}
