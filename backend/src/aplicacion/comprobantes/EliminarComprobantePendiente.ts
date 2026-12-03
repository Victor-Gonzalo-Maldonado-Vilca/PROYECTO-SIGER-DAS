import { ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import { esEliminable, numeroInterno } from '../../dominio/comprobantes/Comprobante';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

export interface ResultadoEliminacionComprobante {
  codigo: 'MSG-70';
  mensaje: string;
  comprobanteId: number;
}

/**
 * ILA-0021 — Eliminar un comprobante antes de su emisión definitiva (INT-021).
 * Solo BORRADOR o LISTO sin serie ni número: uno ya numerado exige anulación ante SUNAT (MSG-69).
 * La transacción origen solo cambia de estado cuando SUNAT acepta, así que un comprobante
 * sin numerar nunca la modificó: al eliminarlo vuelve a estar disponible sin otro UPDATE.
 */
export class EliminarComprobantePendiente {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  /** Paso 10: datos de LBL-14 para el modal de confirmación. */
  async verificar(comprobanteId: number, usuarioSesion: UsuarioAutenticado | undefined) {
    autorizar(usuarioSesion, Modulos.COMPROBANTES);
    return this.uow.ejecutar(async (r) => {
      const c = await this.eliminable(r, comprobanteId);
      return { id: c.id, tipo: c.tipo, numeroInterno: numeroInterno(c.id), cliente: c.cliente };
    });
  }

  /** Pasos 12 a 17: se vuelve a verificar con la fila bloqueada y se elimina. */
  async ejecutar(comprobanteId: number, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoEliminacionComprobante> {
    const usuario = autorizar(usuarioSesion, Modulos.COMPROBANTES);
    return this.uow.ejecutar(async (r) => {
      const c = await this.eliminable(r, comprobanteId);
      await r.comprobantes.eliminar(c.id);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ELIMINAR_COMPROBANTE_PENDIENTE',
        entidad: 'Tab_comprobante_oficial',
        entidadId: c.id,
        detalle: { ilacion: 'ILA-0021', tipo: c.tipo, estado: c.estado, transaccion: `${c.tipoTransaccion}-${c.transaccionId}` },
      });
      return {
        codigo: 'MSG-70',
        mensaje:
          'El comprobante ha sido eliminado exitosamente. La transacción origen ha sido restaurada a su estado anterior y queda disponible para una nueva emisión de comprobante.',
        comprobanteId: c.id,
      };
    });
  }

  private async eliminable(r: RepositoriosTransaccionales, comprobanteId: number) {
    const c = await r.comprobantes.bloquearPorId(comprobanteId);
    if (!c) throw new ErrorDominio('NO-ENCONTRADO', 'El comprobante no existe.');
    if (!esEliminable(c)) {
      throw new ErrorConflicto(
        'MSG-69',
        'No es posible eliminar este comprobante porque ya fue enviado a la SUNAT y cuenta con número de serie oficial asignado. Para anularlo, gestione el procedimiento formal de anulación ante la SUNAT.',
      );
    }
    return c;
  }
}
