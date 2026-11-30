import { ErrorDominio } from '../../dominio/compartido/errores';
import { esFechaValida } from '../../dominio/finanzas/fechas';
import { errorGastoInexistente } from '../../dominio/finanzas/GastoOperativo';
import type { ConsultaGastos } from '../../dominio/finanzas/repositorios';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from '../seguridad/autorizar';

const fecha = (v: unknown) => (typeof v === 'string' && esFechaValida(v) ? v : undefined);

/** ILA-0040 Consultar gastos operativos: solo lectura. */
export class ConsultarGastos {
  constructor(private readonly consulta: ConsultaGastos) {}

  /** TBL-32 filtrada por SEL-13 y SEL-14; un filtro vacío o inválido se ignora. */
  async listar(
    usuarioSesion: UsuarioAutenticado | undefined,
    filtro: { categoriaId?: unknown; desde?: unknown; hasta?: unknown },
  ) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    const categoriaId = Number(filtro.categoriaId);
    const desde = fecha(filtro.desde);
    const hasta = fecha(filtro.hasta);
    if (desde && hasta && desde > hasta) {
      throw new ErrorDominio(
        'MSG-113',
        'El periodo seleccionado no es válido. La fecha inicial no puede ser posterior a la fecha final.',
        'desde',
      );
    }
    return this.consulta.listar({
      categoriaId: Number.isInteger(categoriaId) && categoriaId > 0 ? categoriaId : undefined,
      desde,
      hasta,
    });
  }

  /** BTN-03: datos de MOD-18 (modal). */
  async detalle(usuarioSesion: UsuarioAutenticado | undefined, gastoId: number) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    const gasto = await this.consulta.detalle(gastoId);
    if (!gasto) throw errorGastoInexistente();
    return gasto;
  }

  /** SEL-12 y SEL-13. */
  async categorias(usuarioSesion: UsuarioAutenticado | undefined) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    return this.consulta.categorias();
  }
}
