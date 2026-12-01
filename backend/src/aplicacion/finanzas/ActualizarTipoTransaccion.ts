import { ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import {
  errorNombreDeOtroTipo,
  errorTipoInexistente,
  validarTipoTransaccion,
} from '../../dominio/finanzas/TipoTransaccionNegocio';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

/** ILA-0010 Actualizar tipo de transacción: bloqueo optimista por versión. */
export class ActualizarTipoTransaccion {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(tipoId: number, entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined) {
    const usuario = autorizar(usuarioSesion, Modulos.FINANCIERO);
    const versionVista = Number(entrada.version);
    if (!Number.isInteger(versionVista)) {
      throw new ErrorDominio('VAL-VERSION', 'Falta la versión del tipo de transacción. Recargue el listado.');
    }
    const datos = validarTipoTransaccion(entrada);

    return this.uow.ejecutar(async (r) => {
      const actual = await r.tiposTransaccion.bloquear(tipoId);
      if (!actual) throw errorTipoInexistente();
      if (actual.version !== versionVista) {
        throw new ErrorConflicto('TIPO-MODIFICADO', 'Otro usuario modificó este tipo de transacción. Recargue el listado.');
      }
      if (await r.tiposTransaccion.existeNombre(datos.nombre, tipoId)) throw errorNombreDeOtroTipo();

      const version = await r.tiposTransaccion.actualizar(tipoId, datos);
      const { nombre, descripcion, estado } = actual;
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ACTUALIZAR_TIPO_TRANSACCION',
        entidad: 'Tab_tipo_transaccion',
        entidadId: tipoId,
        detalle: { casoDeUso: 'ILA-0010', anterior: { nombre, descripcion, estado }, nuevo: datos },
      });
      return {
        codigo: 'MSG-40',
        mensaje: 'La información del tipo de transacción ha sido actualizada exitosamente.',
        tipoId,
        version,
      };
    });
  }
}
