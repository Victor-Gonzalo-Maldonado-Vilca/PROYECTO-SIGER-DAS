import { ErrorDominio } from '../../dominio/compartido/errores';
import { esFechaValida } from '../../dominio/finanzas/fechas';
import type { ConsultaIngresos } from '../../dominio/finanzas/repositorios';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from '../seguridad/autorizar';

const fecha = (v: unknown) => (typeof v === 'string' && esFechaValida(v) ? v : undefined);

/** ILA-0059 Consultar ingresos: solo lectura. */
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
    const desde = fecha(filtro.desde);
    const hasta = fecha(filtro.hasta);
    if (!desde || !hasta) throw new ErrorDominio('LBL-22', 'Debe completar la fecha de inicio y la fecha de fin.');
    if (desde > hasta) {
      throw new ErrorDominio('LBL-22', 'La fecha de inicio debe ser anterior o igual a la fecha de fin.');
    }
    const areaId = Number(filtro.areaId);
    const areas = await this.consulta.totales({
      desde,
      hasta,
      areaId: Number.isInteger(areaId) && areaId > 0 ? areaId : undefined,
    });
    // Se suma en céntimos para no arrastrar error de coma flotante.
    const total = areas.reduce((suma, a) => suma + Math.round(a.total * 100), 0) / 100;
    return { areas, total };
  }
}
