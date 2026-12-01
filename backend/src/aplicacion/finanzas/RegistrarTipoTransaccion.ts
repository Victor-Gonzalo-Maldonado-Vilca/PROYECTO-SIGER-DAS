import { errorNombreRegistrado, validarTipoTransaccion } from '../../dominio/finanzas/TipoTransaccionNegocio';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

/** ILA-0008 Registrar tipo de transacción. */
export class RegistrarTipoTransaccion {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined) {
    const usuario = autorizar(usuarioSesion, Modulos.FINANCIERO);
    const datos = validarTipoTransaccion(entrada);

    return this.uow.ejecutar(async (r) => {
      if (await r.tiposTransaccion.existeNombre(datos.nombre)) throw errorNombreRegistrado();
      const { id, codigo } = await r.tiposTransaccion.registrar(datos);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'REGISTRAR_TIPO_TRANSACCION',
        entidad: 'Tab_tipo_transaccion',
        entidadId: id,
        detalle: { casoDeUso: 'ILA-0008', codigo, ...datos },
      });
      return {
        codigo: 'MSG-20',
        mensaje: 'El tipo de transacción ha sido registrado exitosamente.',
        tipoId: id,
        codigoTipo: codigo,
      };
    });
  }
}
