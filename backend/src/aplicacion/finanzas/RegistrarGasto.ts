import { hoyEnLima } from '../../dominio/finanzas/fechas';
import { errorAreaGastoInexistente, errorCategoriaInexistente, validarGasto } from '../../dominio/finanzas/GastoOperativo';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

/** ILA-0039 Registrar gasto operativo; el comprobante no es obligatorio. */
export class RegistrarGasto {
  constructor(
    private readonly uow: UnidadDeTrabajo,
    private readonly hoy: () => string = hoyEnLima,
  ) {}

  async ejecutar(entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined) {
    const usuario = autorizar(usuarioSesion, Modulos.FINANCIERO);
    const datos = validarGasto(entrada, this.hoy());

    return this.uow.ejecutar(async (r) => {
      if (!(await r.gastos.existeCategoria(datos.categoriaId))) throw errorCategoriaInexistente();
      if (datos.areaId !== null && !(await r.ingresos.area(datos.areaId))) throw errorAreaGastoInexistente();
      const gastoId = await r.gastos.registrar(datos, usuario.id);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'REGISTRAR_GASTO',
        entidad: 'Tab_gasto_operativo',
        entidadId: gastoId,
        detalle: { casoDeUso: 'ILA-0039', ...datos },
      });
      return { codigo: 'LBL-01', mensaje: 'El gasto operativo ha sido registrado exitosamente.', gastoId };
    });
  }
}
