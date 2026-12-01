import { esFechaValida } from '../../dominio/finanzas/fechas';
import {
  errorRangoReporte,
  errorReporteNoDisponible,
  muestraRendimiento,
  type ConsultaReportes,
} from '../../dominio/finanzas/ReporteFinanciero';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from '../seguridad/autorizar';

const fecha = (v: unknown) => (typeof v === 'string' && esFechaValida(v) ? v : undefined);

/** ILA-0061 Historial de reportes financieros: solo lectura. */
export class ConsultarReportes {
  constructor(private readonly consulta: ConsultaReportes) {}

  /** TBL-39; un criterio vacío o inválido se ignora, un rango invertido se rechaza. */
  async listar(usuarioSesion: UsuarioAutenticado | undefined, filtro: { q?: unknown; desde?: unknown; hasta?: unknown }) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    const texto = typeof filtro.q === 'string' ? filtro.q.trim() : '';
    const desde = fecha(filtro.desde);
    const hasta = fecha(filtro.hasta);
    if (desde && hasta && desde > hasta) throw errorRangoReporte();
    return this.consulta.listar({ texto: texto || undefined, desde, hasta });
  }

  /** LBL-36 y TBL-38. */
  async detalle(usuarioSesion: UsuarioAutenticado | undefined, reporteId: number) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    const guardado = await this.consulta.detalle(reporteId);
    if (!guardado) throw errorReporteNoDisponible();
    const { rendimientoGuardado, ...reporte } = guardado;
    // «Todas las áreas» es el texto de la consulta para un reporte sin área.
    const muestra = muestraRendimiento(reporte.area === 'Todas las áreas' ? null : reporte.area);
    const rendimientoActual = muestra && rendimientoGuardado === null;
    const rendimiento = !muestra
      ? null
      : (rendimientoGuardado ?? (await this.consulta.rendimiento(reporte.desde, reporte.hasta)));
    return { ...reporte, rendimiento, rendimientoActual };
  }
}
