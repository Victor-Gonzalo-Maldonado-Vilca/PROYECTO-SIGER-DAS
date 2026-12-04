import type { DataSource } from 'typeorm';
import type { ConsultaProductosVendidos, ProductoVendido } from '../../dominio/finanzas/repositorios';

export class ConsultaProductosVendidosTypeORM implements ConsultaProductosVendidos {
  constructor(private readonly ds: DataSource) {}

  // Tab_VTA son las ventas de repuestos; la fecha de venta es la de Lima.
  async ranking(desde: string, hasta: string, categoriaId?: number): Promise<ProductoVendido[]> {
    const filas: Array<Record<string, unknown>> = await this.ds.query(
      `SELECT p.codigo, p.nombre, c.nombre AS categoria,
              SUM(d.cantidad) AS cantidad, SUM(d.subtotal) AS monto
         FROM tab_venta_repuesto v
         JOIN tab_detalle_venta_repuesto d ON d.venta_id = v.id
         JOIN tab_producto p ON p.id = d.producto_id
         JOIN tab_categoria c ON c.id = p.categoria_id
        WHERE (v.fecha AT TIME ZONE 'America/Lima')::date BETWEEN $1 AND $2
          AND ($3::int IS NULL OR p.categoria_id = $3)
     GROUP BY p.id, c.id
     ORDER BY cantidad DESC, monto DESC, p.codigo`,
      [desde, hasta, categoriaId ?? null],
    );
    return filas.map((f) => ({
      codigo: String(f.codigo),
      nombre: String(f.nombre),
      categoria: String(f.categoria),
      cantidad: Number(f.cantidad),
      monto: Number(f.monto),
    }));
  }

  async categorias(): Promise<{ id: number; nombre: string }[]> {
    const filas: Array<Record<string, unknown>> = await this.ds.query(
      `SELECT id, nombre FROM tab_categoria ORDER BY nombre, id`,
    );
    return filas.map((f) => ({ id: Number(f.id), nombre: String(f.nombre) }));
  }
}
