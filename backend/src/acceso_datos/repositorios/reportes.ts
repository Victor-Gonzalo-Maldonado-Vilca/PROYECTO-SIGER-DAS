import type { DataSource, EntityManager } from 'typeorm';
import type {
  ConsultaReportes,
  DatosReporte,
  DetalleReporte,
  FilaReporte,
  FilaReporteGenerado,
  FiltroReportes,
  RepositorioReportes,
  ReporteBloqueado,
  ReporteGuardado,
  TipoPeriodo,
} from '../../dominio/finanzas/ReporteFinanciero';
import type { IngresoMecanico } from '../../dominio/finanzas/repositorios';
import { ingresosPorMecanico } from './ingresos';

type Fila = Record<string, unknown>;

export class RepositorioReportesTypeORM implements RepositorioReportes {
  constructor(private readonly em: EntityManager) {}

  // Una sola sentencia: misma foto de los datos; los sueldos (S20) van solo con «Todas las áreas».
  async desglosar(desde: string, hasta: string, areaId: number | null): Promise<DetalleReporte[]> {
    const filas: Fila[] = await this.em.query(
      `WITH ing AS (SELECT area_id, SUM(monto) AS total FROM tab_ingreso WHERE fecha BETWEEN $1 AND $2 GROUP BY area_id),
            egr AS (SELECT area_id, SUM(monto) AS total FROM tab_gasto_operativo WHERE fecha BETWEEN $1 AND $2 GROUP BY area_id)
       SELECT area_id, area, ingresos, egresos
         FROM (SELECT 0 AS orden, a.id AS area_id, a.nombre AS area, COALESCE(ing.total, 0) AS ingresos, COALESCE(egr.total, 0) AS egresos
                 FROM tab_area_negocio a
                 LEFT JOIN ing ON ing.area_id = a.id
                 LEFT JOIN egr ON egr.area_id = a.id
                WHERE $3::int IS NULL OR a.id = $3
                UNION ALL
               SELECT 1, NULL, 'Gastos generales', 0, total FROM egr WHERE area_id IS NULL AND $3::int IS NULL
                UNION ALL
               SELECT 2, NULL, 'Planilla', 0, SUM(monto) FROM tab_pago_sueldo
                WHERE fecha_pago BETWEEN $1 AND $2 AND $3::int IS NULL
               HAVING SUM(monto) IS NOT NULL) d
     ORDER BY orden, area_id`,
      [desde, hasta, areaId],
    );
    return filas.map((f) => ({
      areaId: f.area_id == null ? null : Number(f.area_id),
      area: String(f.area),
      ingresos: Number(f.ingresos),
      egresos: Number(f.egresos),
    }));
  }

  async rendimiento(desde: string, hasta: string) {
    return ingresosPorMecanico(this.em, { desde, hasta });
  }

  async registrar(
    d: DatosReporte,
    usuarioId: number,
    detalle: FilaReporte[],
    rendimiento: IngresoMecanico[],
  ): Promise<{ id: number; codigo: string }> {
    const [f]: Fila[] = await this.em.query(
      `INSERT INTO tab_reporte_financiero (tipo_periodo, desde, hasta, area_id, usuario_id, rendimiento_guardado)
       VALUES ($1, $2, $3, $4, $5, TRUE) RETURNING id, codigo`,
      [d.tipoPeriodo, d.desde, d.hasta, d.areaId, usuarioId],
    );
    for (const fila of detalle) {
      await this.em.query(
        `INSERT INTO tab_reporte_detalle (reporte_id, area_id, area, ingresos, egresos, utilidad)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [f.id, fila.areaId, fila.area, fila.ingresos, fila.egresos, fila.utilidad],
      );
    }
    for (const m of rendimiento) {
      await this.em.query(
        `INSERT INTO tab_reporte_rendimiento (reporte_id, empleado_id, mecanico, servicios, total)
         VALUES ($1, $2, $3, $4, $5)`,
        [f.id, m.empleadoId, m.mecanico, m.servicios, m.total],
      );
    }
    return { id: Number(f.id), codigo: String(f.codigo) };
  }

  async bloquear(reporteId: number): Promise<ReporteBloqueado | null> {
    const [f]: Fila[] = await this.em.query(
      `SELECT id, codigo, (SELECT COUNT(*) FROM tab_reporte_detalle d WHERE d.reporte_id = r.id) AS areas
         FROM tab_reporte_financiero r WHERE id = $1 FOR UPDATE`,
      [reporteId],
    );
    return f ? { id: Number(f.id), codigo: String(f.codigo), areas: Number(f.areas) } : null;
  }

  async marcarExportacion(reporteId: number): Promise<void> {
    await this.em.query(`UPDATE tab_reporte_financiero SET fecha_exportacion = NOW() WHERE id = $1`, [reporteId]);
  }

  async eliminar(reporteId: number): Promise<void> {
    await this.em.query(`DELETE FROM tab_reporte_detalle WHERE reporte_id = $1`, [reporteId]);
    await this.em.query(`DELETE FROM tab_reporte_rendimiento WHERE reporte_id = $1`, [reporteId]);
    await this.em.query(`DELETE FROM tab_reporte_financiero WHERE id = $1`, [reporteId]);
  }
}

const SELECCION = `SELECT r.id, r.codigo, r.tipo_periodo, TO_CHAR(r.desde, 'YYYY-MM-DD') AS desde,
                          TO_CHAR(r.hasta, 'YYYY-MM-DD') AS hasta, COALESCE(a.nombre, 'Todas las áreas') AS area,
                          r.fecha_generacion, r.rendimiento_guardado
                     FROM tab_reporte_financiero r LEFT JOIN tab_area_negocio a ON a.id = r.area_id`;

const aReporte = (f: Fila): FilaReporteGenerado => ({
  id: Number(f.id),
  codigo: String(f.codigo),
  tipoPeriodo: f.tipo_periodo as TipoPeriodo,
  desde: String(f.desde),
  hasta: String(f.hasta),
  area: String(f.area),
  fechaGeneracion: new Date(f.fecha_generacion as string).toISOString(),
});

export class ConsultaReportesTypeORM implements ConsultaReportes {
  constructor(private readonly ds: DataSource) {}

  // El rango busca reportes cuyo período se cruce con él; strpos evita comodines.
  async listar({ texto, desde, hasta }: FiltroReportes): Promise<FilaReporteGenerado[]> {
    const filas: Fila[] = await this.ds.query(
      `${SELECCION}
        WHERE ($1::text IS NULL
               OR STRPOS(LOWER(r.codigo), LOWER($1)) > 0
               OR STRPOS(LOWER(COALESCE(a.nombre, 'Todas las áreas')), LOWER($1)) > 0)
          AND ($2::date IS NULL OR r.hasta >= $2)
          AND ($3::date IS NULL OR r.desde <= $3)
     ORDER BY r.id DESC`,
      [texto ?? null, desde ?? null, hasta ?? null],
    );
    return filas.map(aReporte);
  }

  async rendimiento(desde: string, hasta: string) {
    return ingresosPorMecanico(this.ds, { desde, hasta });
  }

  async detalle(reporteId: number): Promise<ReporteGuardado | null> {
    const [f]: Fila[] = await this.ds.query(`${SELECCION} WHERE r.id = $1`, [reporteId]);
    if (!f) return null;
    const filas: Fila[] = await this.ds.query(
      `SELECT area_id, area, ingresos, egresos, utilidad
         FROM tab_reporte_detalle WHERE reporte_id = $1 ORDER BY area_id NULLS LAST, id`,
      [reporteId],
    );
    const copia: Fila[] = await this.ds.query(
      `SELECT empleado_id, mecanico, servicios, total FROM tab_reporte_rendimiento WHERE reporte_id = $1 ORDER BY id`,
      [reporteId],
    );
    return {
      ...aReporte(f),
      rendimientoGuardado: f.rendimiento_guardado
        ? copia.map((m) => ({
            empleadoId: Number(m.empleado_id),
            mecanico: String(m.mecanico),
            servicios: Number(m.servicios),
            total: Number(m.total),
          }))
        : null,
      detalle: filas.map((d) => ({
        areaId: d.area_id == null ? null : Number(d.area_id),
        area: String(d.area),
        ingresos: Number(d.ingresos),
        egresos: Number(d.egresos),
        utilidad: Number(d.utilidad),
      })),
    };
  }
}
