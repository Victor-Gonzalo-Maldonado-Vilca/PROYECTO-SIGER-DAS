import type { DataSource } from 'typeorm';
import type { ConsultaModelosVendidos, ModeloVendido } from '../../dominio/finanzas/repositorios';

export class ConsultaModelosVendidosTypeORM implements ConsultaModelosVendidos {
  constructor(private readonly ds: DataSource) {}

  // Agrupa sin distinguir mayúsculas ni espacios; la fecha de venta es la de Lima.
  async ranking(desde: string, hasta: string): Promise<ModeloVendido[]> {
    const filas: Array<Record<string, unknown>> = await this.ds.query(
      `SELECT MIN(TRIM(m.marca)) AS marca, MIN(TRIM(m.modelo)) AS modelo,
              COUNT(*) AS unidades, COALESCE(SUM(v.precio), 0) AS monto
         FROM tab_venta_moto v JOIN tab_moto m ON m.id = v.moto_id
        WHERE (v.fecha AT TIME ZONE 'America/Lima')::date BETWEEN $1 AND $2
     GROUP BY LOWER(TRIM(m.marca)), LOWER(TRIM(m.modelo))
     ORDER BY unidades DESC, monto DESC, marca, modelo`,
      [desde, hasta],
    );
    return filas.map((f) => ({
      marca: String(f.marca ?? '—'),
      modelo: String(f.modelo ?? '—'),
      unidades: Number(f.unidades),
      monto: Number(f.monto),
    }));
  }
}
