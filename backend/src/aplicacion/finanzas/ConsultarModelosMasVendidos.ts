import { ErrorDominio } from '../../dominio/compartido/errores';
import { esFechaValida } from '../../dominio/finanzas/fechas';
import type { ConsultaModelosVendidos } from '../../dominio/finanzas/repositorios';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { esTipoVehiculo } from '../../dominio/ventas/Moto';
import { autorizar } from '../seguridad/autorizar';

const fecha = (v: unknown) => (typeof v === 'string' && esFechaValida(v) ? v : undefined);

/** ILA-0065 Modelos de motos con mayor salida, filtrados por período y SEL-36. */
export class ConsultarModelosMasVendidos {
  constructor(private readonly consulta: ConsultaModelosVendidos) {}

  async ejecutar(usuarioSesion: UsuarioAutenticado | undefined, periodo: { desde?: unknown; hasta?: unknown; tipo?: unknown }) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    const desde = fecha(periodo.desde);
    const hasta = fecha(periodo.hasta);
    if (!desde || !hasta || desde > hasta) {
      throw new ErrorDominio('MSG-150', 'El rango de fechas seleccionado no es válido. Verifique los datos ingresados.', 'desde');
    }
    const tipo = periodo.tipo && periodo.tipo !== 'TODOS' ? periodo.tipo : undefined;
    if (tipo !== undefined && !esTipoVehiculo(tipo)) {
      throw new ErrorDominio('VAL-TIPO-VEHICULO', 'Seleccione un tipo de vehículo válido.', 'tipo');
    }
    const modelos = await this.consulta.ranking(desde, hasta, tipo);
    if (modelos.length > 0) return { modelos };
    return {
      codigo: 'MSG-151',
      mensaje: 'No se encontraron ventas de motos registradas para el período y tipo de vehículo seleccionados.',
      modelos,
    };
  }
}
