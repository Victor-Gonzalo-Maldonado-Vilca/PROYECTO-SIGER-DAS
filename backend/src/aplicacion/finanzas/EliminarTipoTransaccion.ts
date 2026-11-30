import { errorTipoEnUso, errorTipoInexistente, validarBajaTipo } from '../../dominio/finanzas/TipoTransaccionNegocio';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

/** ILA-0011 Eliminar tipo de transacción: borrado físico solo sin operaciones asociadas. */
export class EliminarTipoTransaccion {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  /** BTN-17: datos de LBL-08 si no hay dependencias. */
  async verificar(tipoId: number, usuarioSesion: UsuarioAutenticado | undefined) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    return this.uow.ejecutar((r) => this.eliminable(r, tipoId));
  }

  /** BTN-18: se vuelve a verificar con la fila bloqueada. */
  async ejecutar(tipoId: number, entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined) {
    const usuario = autorizar(usuarioSesion, Modulos.FINANCIERO);
    const { motivo, observaciones } = validarBajaTipo(entrada);

    return this.uow.ejecutar(async (r) => {
      const tipo = await this.eliminable(r, tipoId);
      await r.tiposTransaccion.eliminar(tipoId);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ELIMINAR_TIPO_TRANSACCION',
        entidad: 'Tab_tipo_transaccion',
        entidadId: tipoId,
        motivo,
        detalle: { casoDeUso: 'ILA-0011', codigo: tipo.codigo, nombre: tipo.nombre, observaciones },
      });
      return {
        codigo: 'MSG-43',
        mensaje: 'El tipo de transacción ha sido eliminado exitosamente del sistema.',
        tipoId,
      };
    });
  }

  private async eliminable(r: RepositoriosTransaccionales, tipoId: number) {
    const tipo = await r.tiposTransaccion.bloquear(tipoId);
    if (!tipo) throw errorTipoInexistente();
    if (await r.tiposTransaccion.tieneOperacionesActivas(tipoId)) throw errorTipoEnUso();
    return tipo;
  }
}
