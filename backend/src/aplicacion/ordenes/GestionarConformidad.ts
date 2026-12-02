import { ErrorConflicto } from '../../dominio/compartido/errores';
import {
  errorActualizacionConformidad,
  errorEliminacionConformidad,
  validarEdicionConformidad,
} from '../../dominio/ordenes/ConformidadServicio';
import { EstadoOrden } from '../../dominio/ordenes/OrdenServicio';
import type { ConformidadBloqueada } from '../../dominio/ordenes/repositorios';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

/**
 * ILA-0077 (actualizar) e ILA-0078 (eliminar) de la conformidad de servicio (EDU-0019).
 * La firma, los trabajos y el precio total son inmutables: solo se corrigen kilometraje y observaciones.
 */
export class GestionarConformidad {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async actualizar(
    conformidadId: number,
    entrada: { version?: unknown; kilometraje?: unknown; observaciones?: unknown },
    usuarioSesion: UsuarioAutenticado | undefined,
  ): Promise<{ codigo: 'LBL-01'; mensaje: string; nroConformidad: string; version: number }> {
    const usuario = autorizar(usuarioSesion, Modulos.ORDENES_SERVICIO);
    const datos = validarEdicionConformidad(entrada);

    return this.uow.ejecutar(async (r) => {
      const cs = await r.conformidades.bloquear(conformidadId);
      if (!cs) throw errorActualizacionConformidad('la conformidad no existe');
      if (cs.version !== datos.version) {
        throw new ErrorConflicto(
          'MSG-07',
          `Error en la actualización de conformidad: otro usuario modificó la conformidad ${cs.nroConformidad}, recargue el documento`,
        );
      }
      const version = await r.conformidades.actualizar(cs.id, { kilometraje: datos.kilometraje, observaciones: datos.observaciones });
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ACTUALIZAR_CONFORMIDAD',
        entidad: 'tab_CS',
        entidadId: cs.id,
        detalle: { ilacion: 'ILA-0077', nroConformidad: cs.nroConformidad, kilometraje: datos.kilometraje },
      });
      return { codigo: 'LBL-01', mensaje: 'Actualización de la conformidad realizada con éxito', nroConformidad: cs.nroConformidad, version };
    });
  }

  /** LBL-04: texto del modal de confirmación (pasos 1 y 2). */
  async verificarEliminacion(conformidadId: number, usuarioSesion: UsuarioAutenticado | undefined) {
    autorizar(usuarioSesion, Modulos.ORDENES_SERVICIO);
    return this.uow.ejecutar(async (r) => {
      const cs = exigirEliminable(await r.conformidades.bloquear(conformidadId));
      return {
        conformidadId: cs.id,
        advertencia: `¿Está seguro de que desea eliminar la conformidad ${cs.nroConformidad}? La orden ${cs.nroOrden} volverá a «Por entregar» y se descartará la firma del cliente. Esta operación no puede revertirse.`,
      };
    });
  }

  async eliminar(
    conformidadId: number,
    usuarioSesion: UsuarioAutenticado | undefined,
  ): Promise<{ codigo: 'LBL-01'; mensaje: string; nroConformidad: string }> {
    const usuario = autorizar(usuarioSesion, Modulos.ORDENES_SERVICIO);
    return this.uow.ejecutar(async (r) => {
      const cs = exigirEliminable(await r.conformidades.bloquear(conformidadId));
      await r.conformidades.eliminar(cs.id);
      // Paso 5: la orden retrocede de «Finalizado» a «Por entregar» con su trazabilidad.
      if (cs.estadoOrden !== EstadoOrden.POR_ENTREGAR) {
        await r.ordenes.cambiarEstado(cs.ordenId, EstadoOrden.POR_ENTREGAR);
        await r.historialOrden.registrar({
          ordenId: cs.ordenId,
          anterior: cs.estadoOrden,
          nuevo: EstadoOrden.POR_ENTREGAR,
          usuarioId: usuario.id,
        });
      }
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ELIMINAR_CONFORMIDAD',
        entidad: 'tab_CS',
        entidadId: cs.id,
        detalle: { ilacion: 'ILA-0078', nroConformidad: cs.nroConformidad, ordenId: cs.ordenId, estadoOrdenAnterior: cs.estadoOrden },
      });
      return { codigo: 'LBL-01', mensaje: 'La conformidad de servicio fue eliminada de manera correcta', nroConformidad: cs.nroConformidad };
    });
  }
}

/** Con comprobante vinculado (orden «Entregado») revertir la orden dejaría un comprobante sin respaldo. */
function exigirEliminable(cs: ConformidadBloqueada | null): ConformidadBloqueada {
  if (!cs) throw errorEliminacionConformidad('la conformidad no existe');
  if (cs.comprobanteId !== null || cs.estadoOrden === EstadoOrden.ENTREGADO) {
    throw new ErrorConflicto('MSG-08', `Error en la eliminación de la conformidad: la orden ${cs.nroOrden} ya tiene un comprobante vinculado`);
  }
  return cs;
}
