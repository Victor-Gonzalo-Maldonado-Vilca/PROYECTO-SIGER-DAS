import { ErrorDominio } from '../../dominio/compartido/errores';
import { esFechaValida } from '../../dominio/finanzas/fechas';
import type { ConsultaUtilidad } from '../../dominio/finanzas/repositorios';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from '../seguridad/autorizar';

const fecha = (v: unknown) => (typeof v === 'string' && esFechaValida(v) ? v : undefined);

/** ILA-0043 Calcular utilidad del período: ingresos menos gastos operativos. */
export class CalcularUtilidad {
  constructor(private readonly consulta: ConsultaUtilidad) {}

  async ejecutar(usuarioSesion: UsuarioAutenticado | undefined, periodo: { desde?: unknown; hasta?: unknown }) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    const desde = fecha(periodo.desde);
    const hasta = fecha(periodo.hasta);
    if (!desde || !hasta || desde > hasta) {
      throw new ErrorDominio(
        'MSG-113',
        'El periodo seleccionado no es válido. La fecha inicial no puede ser posterior a la fecha final.',
      );
    }
    const { ingresos, gastos } = await this.consulta.totales(desde, hasta);
    if (ingresos === null && gastos === null) {
      throw new ErrorDominio('MSG-120', 'No existen registros de ingresos ni de gastos para el periodo seleccionado.');
    }
    return {
      codigo: 'MSG-121',
      mensaje: 'El cálculo de la utilidad del periodo se ha generado exitosamente.',
      ingresos: ingresos ?? 0,
      gastos: gastos ?? 0,
      // Se resta en céntimos para no arrastrar error de coma flotante.
      utilidad: (Math.round((ingresos ?? 0) * 100) - Math.round((gastos ?? 0) * 100)) / 100,
    };
  }
}
