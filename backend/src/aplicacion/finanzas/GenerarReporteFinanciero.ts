import { conUtilidad, errorAreaReporte, muestraRendimiento, validarReporte } from '../../dominio/finanzas/ReporteFinanciero';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

/** ILA-0060 Generar reporte financiero: encabezado y desglose en una sola transacción. */
export class GenerarReporteFinanciero {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined) {
    const usuario = autorizar(usuarioSesion, Modulos.FINANCIERO);
    const datos = validarReporte(entrada);

    return this.uow.ejecutar(async (r) => {
      const area = datos.areaId === null ? null : await r.ingresos.area(datos.areaId);
      if (datos.areaId !== null && !area) throw errorAreaReporte();
      const detalle = (await r.reportes.desglosar(datos.desde, datos.hasta, datos.areaId)).map(conUtilidad);
      const rendimiento = muestraRendimiento(area?.nombre ?? null)
        ? await r.reportes.rendimiento(datos.desde, datos.hasta)
        : null;
      const { id, codigo } = await r.reportes.registrar(datos, usuario.id, detalle, rendimiento ?? []);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'GENERAR_REPORTE',
        entidad: 'Tab_REP',
        entidadId: id,
        detalle: { casoDeUso: 'ILA-0060', codigo, ...datos },
      });
      return {
        codigo: 'MSG-141',
        mensaje: `El reporte financiero ha sido generado exitosamente con el código ${codigo}.`,
        reporteId: id,
        codigoReporte: codigo,
        detalle,
        rendimiento,
      };
    });
  }
}
