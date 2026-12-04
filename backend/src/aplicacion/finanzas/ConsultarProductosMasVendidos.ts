import { ErrorDominio } from '../../dominio/compartido/errores';
import { esFechaValida } from '../../dominio/finanzas/fechas';
import type { ConsultaProductosVendidos } from '../../dominio/finanzas/repositorios';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from '../seguridad/autorizar';

const fecha = (v: unknown) => (typeof v === 'string' && esFechaValida(v) ? v : undefined);

/** ILA-0064 Productos más vendidos por período (INP-78, INP-79) y categoría (SEL-34). */
export class ConsultarProductosMasVendidos {
  constructor(private readonly consulta: ConsultaProductosVendidos) {}

  async ejecutar(usuarioSesion: UsuarioAutenticado | undefined, filtro: { desde?: unknown; hasta?: unknown; categoria?: unknown }) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    const desde = fecha(filtro.desde);
    const hasta = fecha(filtro.hasta);
    if (!desde || !hasta || desde > hasta) {
      throw new ErrorDominio('MSG-148', 'El rango de fechas seleccionado no es válido. Verifique los datos ingresados.', 'desde');
    }
    const categoria = filtro.categoria && filtro.categoria !== 'TODAS' ? Number(filtro.categoria) : undefined;
    if (categoria !== undefined && !(Number.isInteger(categoria) && categoria > 0)) {
      throw new ErrorDominio('VAL-CATEGORIA', 'Seleccione una categoría válida.', 'categoria');
    }
    const productos = await this.consulta.ranking(desde, hasta, categoria);
    if (productos.length > 0) return { productos };
    return {
      codigo: 'MSG-149',
      mensaje: 'No se encontraron ventas registradas para el período y categoría seleccionados.',
      productos,
    };
  }

  async categorias(usuarioSesion: UsuarioAutenticado | undefined) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    return this.consulta.categorias();
  }
}
