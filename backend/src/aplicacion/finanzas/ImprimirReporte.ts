import { errorReporteNoDisponible } from '../../dominio/finanzas/ReporteFinanciero';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

/** ILA-0061 e ILA-0062 Imprimir reporte: no cambia montos, solo la fecha de impresión. */
export class ImprimirReporte {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(reporteId: number, usuarioSesion: UsuarioAutenticado | undefined) {
    const usuario = autorizar(usuarioSesion, Modulos.FINANCIERO);

    return this.uow.ejecutar(async (r) => {
      const reporte = await r.reportes.bloquear(reporteId);
      if (!reporte || reporte.areas === 0) throw errorReporteNoDisponible();
      await r.reportes.marcarExportacion(reporteId);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'IMPRIMIR_REPORTE',
        entidad: 'Tab_REP',
        entidadId: reporteId,
        detalle: { casoDeUso: 'ILA-0061', codigo: reporte.codigo },
      });
      return { codigo: 'MSG-143', mensaje: 'La exportación/impresión del reporte se completó correctamente.' };
    });
  }
}
