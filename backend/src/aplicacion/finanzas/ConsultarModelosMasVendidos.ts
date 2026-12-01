import { ErrorDominio } from '../../dominio/compartido/errores';
import { esFechaValida } from '../../dominio/finanzas/fechas';
import type { ConsultaModelosVendidos } from '../../dominio/finanzas/repositorios';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from '../seguridad/autorizar';

const fecha = (v: unknown) => (typeof v === 'string' && esFechaValida(v) ? v : undefined);

/** ILA-0065 Modelos de motos con mayor salida; sin tipo de vehículo porque Tab_moto no lo guarda. */
export class ConsultarModelosMasVendidos {
  constructor(private readonly consulta: ConsultaModelosVendidos) {}

  async ejecutar(usuarioSesion: UsuarioAutenticado | undefined, periodo: { desde?: unknown; hasta?: unknown }) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    const desde = fecha(periodo.desde);
    const hasta = fecha(periodo.hasta);
    if (!desde || !hasta || desde > hasta) {
      throw new ErrorDominio('MSG-150', 'El rango de fechas seleccionado no es válido. Verifique los datos ingresados.', 'desde');
    }
    const modelos = await this.consulta.ranking(desde, hasta);
    if (modelos.length > 0) return { modelos };
    return {
      codigo: 'MSG-151',
      mensaje: 'No se encontraron ventas de motos registradas para el período y tipo de vehículo seleccionados.',
      modelos,
    };
  }
}
