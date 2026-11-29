import { ErrorAutorizacion, ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import { EstadoComprobante } from '../../dominio/comprobantes/Comprobante';
import type { ConsultaComprobantes } from '../../dominio/comprobantes/repositorios';
import { TipoTransaccion } from '../../dominio/comprobantes/TransaccionFacturable';
import { EstadoOrden } from '../../dominio/ordenes/OrdenServicio';
import type { ConsultaOrdenes } from '../../dominio/ordenes/repositorios';
import { MENSAJE_PENDIENTE_FACTURACION, motivoNoVinculable } from '../../dominio/ordenes/VinculacionComprobante';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

export interface ResultadoVinculacion {
  codigo: 'LBL-01';
  mensaje: string;
  nroOrden: string;
  /** LBL-03 */
  estado: EstadoOrden.ENTREGADO;
  comprobante: string;
}

/**
 * ILA-0007 (EDU-0002) / CU-TAL-08 — Vincular repuestos y servicios con el
 * comprobante de pago (INT-007). Actor: Administrador/Recepcionista (ACT-0001,
 * perfil GERENTE).
 *
 *  1-2. SEL-04: órdenes Finalizado sin vincular; detalle TBL-05/06/07 y TBL-02.
 *  3-6. BTN-10 «Vincular comprobante»: busca el comprobante EMITIDO de la orden
 *       (emitido antes en MOD-08, ILA-0018) y lo muestra en LBL-05. Si no hay,
 *       «Pendiente de Facturación» (flujo 4.a) y no se puede entregar.
 *  8-11. BTN-11 «Confirmar vinculación»: en UNA transacción guarda la FK al
 *       comprobante, pasa la orden de Finalizado a Entregado y registra la
 *       trazabilidad (Tab_trazabilidad).
 *  Flujo 2.a / RN-TAL-16: al menos un servicio y un repuesto.
 *  RN-TAL-17: un único comprobante por orden.
 */
export class VincularComprobanteOrden {
  constructor(
    private readonly uow: UnidadDeTrabajo,
    private readonly ordenes: ConsultaOrdenes,
    private readonly comprobantes: ConsultaComprobantes,
  ) {}

  private actor(usuarioSesion: UsuarioAutenticado | undefined): UsuarioAutenticado {
    const usuario = autorizar(usuarioSesion, Modulos.ORDENES_SERVICIO);
    if (usuario.rol !== Rol.GERENTE) {
      throw new ErrorAutorizacion('Solo el administrador (gerente) puede vincular comprobantes a las órdenes.');
    }
    return usuario;
  }

  /** SEL-04: órdenes Finalizado sin comprobante vinculado. */
  porVincular(usuario: UsuarioAutenticado | undefined) {
    this.actor(usuario);
    return this.ordenes.porVincular();
  }

  /** Paso 2: detalle de la orden y, si no se puede vincular, el motivo (flujo 2.a). */
  async detalle(usuario: UsuarioAutenticado | undefined, ordenId: number) {
    this.actor(usuario);
    const d = await this.ordenes.detalleVinculacion(ordenId);
    if (!d) throw new ErrorDominio('NO-ENCONTRADO', 'La orden de servicio no existe.');
    const motivo = motivoNoVinculable({
      id: d.orden.id,
      nroOrden: d.orden.nroOrden,
      estado: d.orden.estado,
      clienteId: 0,
      comprobanteId: d.orden.comprobanteId,
      servicios: d.servicios.length,
      repuestos: d.repuestos.length,
    });
    // Orden ya vinculada: se muestra en modo consulta histórica con su comprobante.
    const comprobante = d.orden.comprobanteId ? await this.comprobantes.documento(d.orden.comprobanteId) : null;
    return { ...d, bloqueo: motivo && motivo.codigo !== 'ORDEN-YA-VINCULADA' ? motivo : null, comprobante };
  }

  /** BTN-10: vista previa del comprobante emitido para la orden (LBL-05). */
  async buscarComprobante(usuario: UsuarioAutenticado | undefined, ordenId: number) {
    this.actor(usuario);
    const vigente = await this.comprobantes.vigenteDeTransaccion(TipoTransaccion.ORDEN_SERVICIO, ordenId);
    if (!vigente) throw new ErrorDominio('PENDIENTE-FACTURACION', MENSAJE_PENDIENTE_FACTURACION);
    if (vigente.estado !== EstadoComprobante.EMITIDO) {
      throw new ErrorDominio(
        'PENDIENTE-FACTURACION',
        'Pendiente de Facturación: el comprobante de esta orden aún no ha sido aceptado por SUNAT. Vuelva a intentarlo cuando figure como emitido.',
      );
    }
    const documento = await this.comprobantes.documento(vigente.id);
    if (!documento) throw new ErrorDominio('PENDIENTE-FACTURACION', MENSAJE_PENDIENTE_FACTURACION);
    return documento;
  }

  /** BTN-11: confirma la vinculación (pasos 9 a 12). */
  async confirmar(
    usuarioSesion: UsuarioAutenticado | undefined,
    ordenId: number,
    entrada: Record<string, unknown>,
  ): Promise<ResultadoVinculacion> {
    const usuario = this.actor(usuarioSesion);
    const comprobanteVisto = Number(entrada.comprobanteId);
    if (!Number.isInteger(comprobanteVisto) || comprobanteVisto <= 0) {
      throw new ErrorDominio('VAL-COMPROBANTE', 'Busque el comprobante de la orden (Vincular comprobante) antes de confirmar.');
    }

    return this.uow.ejecutar(async (r) => {
      const orden = await r.ordenes.bloquearParaVinculacion(ordenId);
      if (!orden) throw new ErrorDominio('NO-ENCONTRADO', 'La orden de servicio no existe.');
      const motivo = motivoNoVinculable(orden);
      if (motivo) {
        throw motivo.codigo === 'ORDEN-YA-VINCULADA'
          ? new ErrorConflicto(motivo.codigo, motivo.mensaje)
          : new ErrorDominio(motivo.codigo, motivo.mensaje);
      }

      // Paso 9: integridad de la asociación orden <-> comprobante.
      const comprobante = await r.comprobantes.vigenteDeTransaccion(TipoTransaccion.ORDEN_SERVICIO, orden.id);
      if (!comprobante || comprobante.estado !== EstadoComprobante.EMITIDO) {
        throw new ErrorDominio('PENDIENTE-FACTURACION', MENSAJE_PENDIENTE_FACTURACION);
      }
      if (comprobante.id !== comprobanteVisto) {
        throw new ErrorConflicto(
          'COMPROBANTE-CAMBIO',
          'El comprobante de la orden cambió desde que lo consultó. Vuelva a buscarlo antes de confirmar.',
        );
      }
      if (comprobante.clienteId !== orden.clienteId) {
        throw new ErrorDominio(
          'COMPROBANTE-OTRO-CLIENTE',
          `El comprobante ${comprobante.numeroCompleto} no corresponde al cliente de la orden ${orden.nroOrden}.`,
        );
      }

      // Pasos 10 y 11: vínculo permanente + Finalizado -> Entregado + trazabilidad.
      await r.ordenes.vincularComprobante(orden.id, comprobante.id, usuario.id);
      await r.historialOrden.registrar({
        ordenId: orden.id,
        anterior: EstadoOrden.FINALIZADO,
        nuevo: EstadoOrden.ENTREGADO,
        usuarioId: usuario.id,
      });
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'VINCULAR_COMPROBANTE_ORDEN',
        entidad: 'Tab_orden_servicio',
        entidadId: orden.id,
        detalle: {
          casoDeUso: 'CU-TAL-08',
          ilacion: 'ILA-0007',
          comprobanteId: comprobante.id,
          comprobante: comprobante.numeroCompleto,
        },
      });

      return {
        codigo: 'LBL-01',
        mensaje: `Comprobante ${comprobante.numeroCompleto} vinculado. La orden ${orden.nroOrden} quedó Entregada`,
        nroOrden: orden.nroOrden,
        estado: EstadoOrden.ENTREGADO,
        comprobante: comprobante.numeroCompleto,
      };
    });
  }
}
