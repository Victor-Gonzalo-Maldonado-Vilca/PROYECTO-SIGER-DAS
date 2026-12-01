import { errorReporteNoDisponible } from '../../dominio/finanzas/ReporteFinanciero';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { GeneradorPdf } from '../puertos/GeneradorPdf';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';
import type { ConsultarReportes } from './ConsultarReportes';

/** ILA-0061 e ILA-0062 BTN-70: PDF sin copia en la base; solo se registra la fecha de exportación. */
export class ExportarReporte {
  constructor(
    private readonly uow: UnidadDeTrabajo,
    private readonly consultar: ConsultarReportes,
    private readonly pdf: GeneradorPdf,
  ) {}

  async ejecutar(reporteId: number, usuarioSesion: UsuarioAutenticado | undefined) {
    const usuario = autorizar(usuarioSesion, Modulos.FINANCIERO);
    const reporte = await this.consultar.detalle(usuario, reporteId);
    if (reporte.detalle.length === 0) throw errorReporteNoDisponible();
    // Se genera antes de escribir: si falla, no queda marcado como exportado.
    const archivo = this.pdf.generar(reporte);

    return this.uow.ejecutar(async (r) => {
      const bloqueado = await r.reportes.bloquear(reporteId);
      if (!bloqueado || bloqueado.areas === 0) throw errorReporteNoDisponible();
      await r.reportes.marcarExportacion(reporteId);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'EXPORTAR_REPORTE',
        entidad: 'Tab_REP',
        entidadId: reporteId,
        detalle: { casoDeUso: 'ILA-0061', codigo: bloqueado.codigo },
      });
      return {
        codigo: 'MSG-143',
        mensaje: 'La exportación/impresión del reporte se completó correctamente.',
        nombreArchivo: `${bloqueado.codigo}.pdf`,
        contenido: archivo.toString('base64'),
      };
    });
  }
}
