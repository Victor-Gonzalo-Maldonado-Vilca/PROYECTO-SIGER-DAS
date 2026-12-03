import type { EntityManager } from 'typeorm';
import type { VentaMotoRegistrada, RepositorioVentasRepuesto } from '../../dominio/ventas/repositorios';
import type { NuevaVentaRepuesto } from '../../dominio/ventas/VentaRepuesto';

export class RepositorioVentasRepuestoTypeORM implements RepositorioVentasRepuesto {
  constructor(private readonly em: EntityManager) {}

  async registrar(v: NuevaVentaRepuesto): Promise<VentaMotoRegistrada> {
    const [f]: Array<Record<string, unknown>> = await this.em.query(
      `INSERT INTO tab_venta_repuesto (total, cliente_id, usuario_id) VALUES ($1, $2, $3)
       RETURNING id, nro_venta, fecha`,
      [v.total, v.clienteId, v.usuarioId],
    );
    for (const d of v.detalle) {
      await this.em.query(
        `INSERT INTO tab_detalle_venta_repuesto (venta_id, producto_id, descripcion, cantidad, precio_unit, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [f.id, d.productoId, d.descripcion, d.cantidad, d.precioUnitario, d.subtotal],
      );
    }
    return { id: Number(f.id), nroVenta: String(f.nro_venta), fecha: f.fecha as Date };
  }
}
