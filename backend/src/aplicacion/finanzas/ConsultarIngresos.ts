import { ErrorDominio } from '../../dominio/compartido/errores';
import { esFechaValida } from '../../dominio/finanzas/fechas';
import type { ConsultaIngresos } from '../../dominio/finanzas/repositorios';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from '../seguridad/autorizar';

const fecha = (v: unknown) => (typeof v === 'string' && esFechaValida(v) ? v : undefined);

const idOpcional = (v: unknown) => {
  const id = Number(v);
  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : undefined;
};

// LBL-22 (ILA-0059) y LBL-24 (ILA-0058) validan el rango con los mismos textos.
function rango(codigo: 'LBL-22' | 'LBL-24', filtro: { desde?: unknown; hasta?: unknown }) {
  const desde = fecha(filtro.desde);
  const hasta = fecha(filtro.hasta);
  if (!desde || !hasta) throw new ErrorDominio(codigo, 'Debe completar la fecha de inicio y la fecha de fin.');
  if (desde > hasta) throw new ErrorDominio(codigo, 'La fecha de inicio debe ser anterior o igual a la fecha de fin.');
  return { desde, hasta };
}

// Se suma en céntimos para no arrastrar error de coma flotante.
const sumar = (filas: { total: number }[]) => filas.reduce((suma, f) => suma + Math.round(f.total * 100), 0) / 100;

/** ILA-0058 e ILA-0059: consultas de ingresos, solo lectura. */
export class ConsultarIngresos {
  constructor(private readonly consulta: ConsultaIngresos) {}

  /** INP-69: busca por código, fecha o área. */
  async listar(usuarioSesion: UsuarioAutenticado | undefined, texto?: unknown) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    const criterio = typeof texto === 'string' && texto.trim() ? texto.trim() : undefined;
    return this.consulta.listar(criterio);
  }

  /** SEL-20 y SEL-23. */
  async areas(usuarioSesion: UsuarioAutenticado | undefined) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    return this.consulta.areas();
  }

  /** SEL-21. */
  async mecanicos(usuarioSesion: UsuarioAutenticado | undefined) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    return this.consulta.mecanicos();
  }

  /** TBL-29 y LBL-23; sin área se consultan todas. */
  async totales(
    usuarioSesion: UsuarioAutenticado | undefined,
    filtro: { desde?: unknown; hasta?: unknown; areaId?: unknown },
  ) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    const areas = await this.consulta.totales({ ...rango('LBL-22', filtro), areaId: idOpcional(filtro.areaId) });
    return { areas, total: sumar(areas) };
  }

  /** TBL-30 y LBL-25; sin mecánico se consultan todos. */
  async porMecanico(
    usuarioSesion: UsuarioAutenticado | undefined,
    filtro: { desde?: unknown; hasta?: unknown; empleadoId?: unknown },
  ) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    const mecanicos = await this.consulta.porMecanico({
      ...rango('LBL-24', filtro),
      empleadoId: idOpcional(filtro.empleadoId),
    });
    return { mecanicos, total: sumar(mecanicos) };
  }
}
