import type { EntityManager } from 'typeorm';
import type {
  DatosReporte,
  DetalleReporte,
  FilaReporte,
  RepositorioReportes,
} from '../../dominio/finanzas/ReporteFinanciero';

type Fila = Record<string, unknown>;

export class RepositorioReportesTypeORM implements RepositorioReportes {
  constructor(private readonly em: EntityManager) {}

  // Una sola sentencia: ingresos y egresos salen de la misma foto de los datos.
  async desglosar(desde: string, hasta: string, areaId: number | null): Promise<DetalleReporte[]> {
    const filas: Fila[] = await this.em.query(
      `WITH ing AS (SELECT area_id, SUM(monto) AS total FROM tab_ingreso WHERE fecha BETWEEN $1 AND $2 GROUP BY area_id),
            egr AS (SELECT area_id, SUM(monto) AS total FROM tab_gasto_operativo WHERE fecha BETWEEN $1 AND $2 GROUP BY area_id)
       SELECT area_id, area, ingresos, egresos
         FROM (SELECT a.id AS area_id, a.nombre AS area, COALESCE(ing.total, 0) AS ingresos, COALESCE(egr.total, 0) AS egresos
                 FROM tab_area_negocio a
                 LEFT JOIN ing ON ing.area_id = a.id
                 LEFT JOIN egr ON egr.area_id = a.id
                WHERE $3::int IS NULL OR a.id = $3
                UNION ALL
               SELECT NULL, 'Gastos generales', 0, total FROM egr WHERE area_id IS NULL AND $3::int IS NULL) d
     ORDER BY area_id NULLS LAST`,
      [desde, hasta, areaId],
    );
    return filas.map((f) => ({
      areaId: f.area_id == null ? null : Number(f.area_id),
      area: String(f.area),
      ingresos: Number(f.ingresos),
      egresos: Number(f.egresos),
    }));
  }

  async registrar(d: DatosReporte, usuarioId: number, detalle: FilaReporte[]): Promise<{ id: number; codigo: string }> {
    const [f]: Fila[] = await this.em.query(
      `INSERT INTO tab_reporte_financiero (tipo_periodo, desde, hasta, area_id, usuario_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, codigo`,
      [d.tipoPeriodo, d.desde, d.hasta, d.areaId, usuarioId],
    );
    for (const fila of detalle) {
      await this.em.query(
        `INSERT INTO tab_reporte_detalle (reporte_id, area_id, area, ingresos, egresos, utilidad)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [f.id, fila.areaId, fila.area, fila.ingresos, fila.egresos, fila.utilidad],
      );
    }
    return { id: Number(f.id), codigo: String(f.codigo) };
  }
}
