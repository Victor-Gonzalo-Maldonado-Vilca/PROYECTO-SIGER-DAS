import { errorReporteNoEliminable, validarMotivoReporte } from '../../dominio/finanzas/ReporteFinanciero';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

/** ILA-0063 Eliminar reporte generado por error, con motivo auditado. */
export class EliminarReporte {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(reporteId: number, entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined) {
    const usuario = autorizar(usuarioSesion, Modulos.FINANCIERO);
    const motivo = validarMotivoReporte(entrada.motivo);

    return this.uow.ejecutar(async (r) => {
      const reporte = await r.reportes.bloquear(reporteId);
      if (!reporte) throw errorReporteNoEliminable();
      await r.reportes.eliminar(reporteId);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ELIMINAR_REPORTE',
        entidad: 'Tab_REP',
        entidadId: reporteId,
        detalle: { casoDeUso: 'ILA-0063', codigo: reporte.codigo, motivo },
      });
      return {
        codigo: 'MSG-147',
        mensaje: 'El reporte financiero ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse.',
      };
    });
  }
}
