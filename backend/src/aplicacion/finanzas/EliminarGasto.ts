import { ErrorDominio } from '../../dominio/compartido/errores';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

/** ILA-0042 Eliminar gasto operativo, tras confirmar en MOD-19. */
export class EliminarGasto {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(gastoId: number, usuarioSesion: UsuarioAutenticado | undefined) {
    const usuario = autorizar(usuarioSesion, Modulos.FINANCIERO);
    return this.uow.ejecutar(async (r) => {
      const gasto = await r.gastos.bloquear(gastoId);
      if (!gasto) throw new ErrorDominio('MSG-118', 'El registro ya no existe o fue eliminado previamente.');
      await r.gastos.eliminar(gastoId);
      const { concepto, monto, fecha, categoriaId } = gasto;
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ELIMINAR_GASTO',
        entidad: 'Tab_gasto_operativo',
        entidadId: gastoId,
        detalle: { casoDeUso: 'ILA-0042', concepto, monto, fecha, categoriaId },
      });
      return { codigo: 'MSG-119', mensaje: 'El gasto operativo ha sido eliminado exitosamente.', gastoId };
    });
  }
}
