import type { DataSource } from 'typeorm';
import type { ConsultaModelosVendidos, ModeloVendido } from '../../dominio/finanzas/repositorios';
import type { TipoVehiculo } from '../../dominio/ventas/Moto';

export class ConsultaModelosVendidosTypeORM implements ConsultaModelosVendidos {
  constructor(private readonly ds: DataSource) {}

  // Agrupa sin distinguir mayúsculas ni espacios; la fecha de venta es la de Lima.
  async ranking(desde: string, hasta: string, tipo?: TipoVehiculo): Promise<ModeloVendido[]> {
    const filas: Array<Record<string, unknown>> = await this.ds.query(
      `SELECT MIN(TRIM(m.marca)) AS marca, MIN(TRIM(m.modelo)) AS modelo, m.tipo_vehiculo,
              COUNT(*) AS unidades, COALESCE(SUM(v.precio), 0) AS monto
         FROM tab_venta_moto v JOIN tab_moto m ON m.id = v.moto_id
        WHERE (v.fecha AT TIME ZONE 'America/Lima')::date BETWEEN $1 AND $2
          AND ($3::text IS NULL OR m.tipo_vehiculo = $3)
     GROUP BY LOWER(TRIM(m.marca)), LOWER(TRIM(m.modelo)), m.tipo_vehiculo
     ORDER BY unidades DESC, monto DESC, marca, modelo`,
      [desde, hasta, tipo ?? null],
    );
    return filas.map((f) => ({
      marca: String(f.marca ?? '—'),
      modelo: String(f.modelo ?? '—'),
      tipoVehiculo: f.tipo_vehiculo as TipoVehiculo,
      unidades: Number(f.unidades),
      monto: Number(f.monto),
    }));
  }
}
