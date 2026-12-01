import { ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import { hoyEnLima } from '../../dominio/finanzas/fechas';
import { errorAreaGastoInexistente, errorCategoriaInexistente, validarGasto } from '../../dominio/finanzas/GastoOperativo';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

/** ILA-0041 Actualizar gasto operativo: bloqueo optimista por versión. */
export class ActualizarGasto {
  constructor(
    private readonly uow: UnidadDeTrabajo,
    private readonly hoy: () => string = hoyEnLima,
  ) {}

  async ejecutar(gastoId: number, entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined) {
    const usuario = autorizar(usuarioSesion, Modulos.FINANCIERO);
    const versionVista = Number(entrada.version);
    if (!Number.isInteger(versionVista)) {
      throw new ErrorDominio('VAL-VERSION', 'Falta la versión del gasto. Recargue el listado.');
    }
    const datos = validarGasto(entrada, this.hoy());

    return this.uow.ejecutar(async (r) => {
      const actual = await r.gastos.bloquear(gastoId);
      if (!actual) {
        throw new ErrorDominio(
          'MSG-115',
          'El registro que intenta actualizar ya no existe. Puede haber sido eliminado previamente.',
        );
      }
      if (actual.version !== versionVista) {
        throw new ErrorConflicto('GASTO-MODIFICADO', 'Otro usuario modificó este gasto. Recargue el listado.');
      }
      if (!(await r.gastos.existeCategoria(datos.categoriaId))) throw errorCategoriaInexistente();
      if (datos.areaId !== null && !(await r.ingresos.area(datos.areaId))) throw errorAreaGastoInexistente();

      const version = await r.gastos.actualizar(gastoId, datos);
      const { concepto, monto, fecha, categoriaId, areaId } = actual;
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ACTUALIZAR_GASTO',
        entidad: 'Tab_gasto_operativo',
        entidadId: gastoId,
        detalle: { casoDeUso: 'ILA-0041', anterior: { concepto, monto, fecha, categoriaId, areaId }, nuevo: datos },
      });
      return { codigo: 'MSG-116', mensaje: 'El gasto operativo ha sido actualizado exitosamente.', gastoId, version };
    });
  }
}
