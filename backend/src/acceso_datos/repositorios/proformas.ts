import type { DataSource, EntityManager } from 'typeorm';
import type { EstadoProforma, PartidaProforma } from '../../dominio/ventas/Proforma';
import type {
  ClienteParaProforma,
  ConsultaProformas,
  DetalleProforma,
  FilaProforma,
  OrdenPresupuestable,
  ProductoParaProforma,
  ProformaParaEdicion,
  RepositorioProformas,
} from '../../dominio/ventas/repositorios';
import { traducirErrorBD } from '../erroresBD';

/* EDU-0021 Proformas: tab_P (cabecera) y tab_DP (partidas). SQL parametrizado. */

type Fila = Record<string, unknown>;

/** ¿La orden de la proforma ya tiene comprobante vigente? (MSG-16) */
const FACTURADA = (alias: string) => `(${alias}.orden_id IS NOT NULL AND EXISTS (
  SELECT 1 FROM tab_comprobante_oficial co
   WHERE co.tipo_transaccion = 'ORDEN_SERVICIO' AND co.transaccion_id = ${alias}.orden_id
     AND co.estado <> 'RECHAZADO'))`;

const aPartida = (f: Fila): PartidaProforma => ({
  tipo: f.tipo_item as PartidaProforma['tipo'],
  productoId: f.producto_id == null ? null : Number(f.producto_id),
  codigo: (f.codigo_item as string | null) ?? null,
  descripcion: String(f.descripcion),
  cantidad: Number(f.cantidad),
  costoUnitario: Number(f.costo_unit),
  subtotal: Number(f.subtotal),
});

export class RepositorioProformasTypeORM implements RepositorioProformas {
  constructor(private readonly em: EntityManager) {}

  async productos(ids: number[]): Promise<ProductoParaProforma[]> {
    if (ids.length === 0) return [];
    const filas: Fila[] = await this.em.query(
      `SELECT p.id, p.codigo, p.nombre, p.precio_venta
         FROM tab_producto p JOIN tab_categoria c ON c.id = p.categoria_id
        WHERE p.id = ANY($1::int[]) AND c.tipo IN ('REPUESTOS', 'ACCESORIOS')`,
      [ids],
    );
    return filas.map((f) => ({
      id: Number(f.id),
      codigo: String(f.codigo),
      nombre: String(f.nombre),
      precioVenta: Number(f.precio_venta),
    }));
  }

  async activaDeOrden(ordenId: number): Promise<string | null> {
    const [f]: Fila[] = await this.em.query(
      `SELECT nro_proforma FROM tab_p WHERE orden_id = $1 AND estado IN ('PENDIENTE', 'APROBADA') LIMIT 1`,
      [ordenId],
    );
    return f ? String(f.nro_proforma) : null;
  }

  async registrar(c: { clienteId: number; ordenId: number | null; total: number; usuarioId: number }) {
    try {
      const [f]: Fila[] = await this.em.query(
        `INSERT INTO tab_p (estado, total, cliente_id, orden_id, usuario_id)
         VALUES ('PENDIENTE', $1, $2, $3, $4)
         RETURNING id, nro_proforma`,
        [c.total, c.clienteId, c.ordenId, c.usuarioId],
      );
      return { id: Number(f.id), nroProforma: String(f.nro_proforma) };
    } catch (error) {
      throw traducirErrorBD(error); // uq_p_activa_por_orden: otra proforma activa a la vez
    }
  }

  async guardarPartidas(proformaId: number, partidas: PartidaProforma[]): Promise<void> {
    for (const p of partidas) {
      await this.em.query(
        `INSERT INTO tab_dp (proforma_id, tipo_item, producto_id, codigo_item, descripcion, cantidad, costo_unit, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [proformaId, p.tipo, p.productoId, p.codigo, p.descripcion, p.cantidad, p.costoUnitario, p.subtotal],
      );
    }
  }

  async bloquear(id: number): Promise<ProformaParaEdicion | null> {
    const [f]: Fila[] = await this.em.query(
      `SELECT p.id, p.nro_proforma, p.estado, p.orden_id, p.cliente_id, p.version, ${FACTURADA('p')} AS facturada
         FROM tab_p p
        WHERE p.id = $1
          FOR UPDATE OF p`,
      [id],
    );
    if (!f) return null;
    return {
      id: Number(f.id),
      nroProforma: String(f.nro_proforma),
      estado: f.estado as EstadoProforma,
      ordenId: f.orden_id == null ? null : Number(f.orden_id),
      clienteId: Number(f.cliente_id),
      version: Number(f.version),
      facturada: Boolean(f.facturada),
    };
  }

  async reemplazarPartidas(proformaId: number, partidas: PartidaProforma[]): Promise<void> {
    await this.em.query(`DELETE FROM tab_dp WHERE proforma_id = $1`, [proformaId]);
    await this.guardarPartidas(proformaId, partidas);
  }

  async actualizar(id: number, d: { estado: EstadoProforma; total: number; usuarioId: number }): Promise<number> {
    const [[f]]: [Fila[], number] = await this.em.query(
      `UPDATE tab_p
          SET estado = $2, total = $3, usuario_id = $4, fecha_actualizacion = NOW(), version = version + 1
        WHERE id = $1
    RETURNING version`,
      [id, d.estado, d.total, d.usuarioId],
    );
    return Number(f.version);
  }

  async eliminar(id: number): Promise<void> {
    try {
      await this.em.query(`DELETE FROM tab_p WHERE id = $1`, [id]); // tab_dp: ON DELETE CASCADE
    } catch (error) {
      throw traducirErrorBD(error);
    }
  }
}

// ---------------------------------------------------------------- Lecturas

const SELECT_FILA = `
  SELECT p.id, p.nro_proforma, p.orden_id, os.nro_orden, c.nombre_razon_social AS cliente, p.fecha, p.total, p.estado,
         ${FACTURADA('p')} AS facturada
    FROM tab_p p
    JOIN tab_cliente c   ON c.id = p.cliente_id
LEFT JOIN tab_os os      ON os.id = p.orden_id`;

const aFila = (f: Fila): FilaProforma => ({
  id: Number(f.id),
  nroProforma: String(f.nro_proforma),
  ordenId: f.orden_id == null ? null : Number(f.orden_id),
  nroOrden: (f.nro_orden as string | null) ?? null,
  cliente: String(f.cliente),
  fecha: f.fecha as Date,
  total: Number(f.total),
  estado: f.estado as EstadoProforma,
  facturada: Boolean(f.facturada),
});

export class ConsultaProformasTypeORM implements ConsultaProformas {
  constructor(private readonly ds: DataSource) {}

  async listar(filtro: { texto?: string; estado?: EstadoProforma }): Promise<FilaProforma[]> {
    // INP-25: N.° de proforma u orden · SEL-09: estado
    const filas: Fila[] = await this.ds.query(
      `${SELECT_FILA}
        WHERE ($1::text IS NULL OR p.nro_proforma ILIKE '%' || $1 || '%' OR os.nro_orden ILIKE '%' || $1 || '%')
          AND ($2::text IS NULL OR p.estado = $2)
     ORDER BY p.fecha DESC, p.id DESC
        LIMIT 200`,
      [filtro.texto ?? null, filtro.estado ?? null],
    );
    return filas.map(aFila);
  }

  async detalle(id: number): Promise<DetalleProforma | null> {
    const [f]: Fila[] = await this.ds.query(
      `SELECT x.*, p.version, p.cliente_id, c.numero_documento, m.placa
         FROM (${SELECT_FILA} WHERE p.id = $1) x
         JOIN tab_p p        ON p.id = x.id
         JOIN tab_cliente c  ON c.id = p.cliente_id
    LEFT JOIN tab_os os      ON os.id = p.orden_id
    LEFT JOIN tab_moto m     ON m.id = os.moto_id`,
      [id],
    );
    if (!f) return null;
    const partidas: Fila[] = await this.ds.query(
      `SELECT tipo_item, producto_id, codigo_item, descripcion, cantidad, costo_unit, subtotal
         FROM tab_dp WHERE proforma_id = $1 ORDER BY id`,
      [id],
    );
    return {
      ...aFila(f),
      version: Number(f.version),
      clienteId: Number(f.cliente_id),
      documentoCliente: (f.numero_documento as string | null) ?? null,
      placa: (f.placa as string | null) ?? null,
      partidas: partidas.map(aPartida),
    };
  }

  async ordenesPresupuestables(): Promise<OrdenPresupuestable[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT os.id, os.nro_orden, os.estado, c.nombre_razon_social AS cliente, m.placa
         FROM tab_os os
         JOIN tab_cliente c ON c.id = os.cliente_id
         JOIN tab_moto m    ON m.id = os.moto_id
        WHERE os.estado IN ('RECEPCIONADO', 'EN_PROCESO')
          AND NOT EXISTS (SELECT 1 FROM tab_p p WHERE p.orden_id = os.id AND p.estado IN ('PENDIENTE', 'APROBADA'))
     ORDER BY os.fecha_recepcion`,
    );
    return filas.map((f) => ({
      id: Number(f.id),
      nroOrden: String(f.nro_orden),
      estado: String(f.estado),
      cliente: String(f.cliente),
      placa: (f.placa as string | null) ?? null,
    }));
  }

  async clientes(texto?: string): Promise<ClienteParaProforma[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT id, nombre_razon_social, numero_documento
         FROM tab_cliente
        WHERE estado = 'ACTIVO'
          AND ($1::text IS NULL OR nombre_razon_social ILIKE '%' || $1 || '%' OR numero_documento LIKE $1 || '%')
     ORDER BY nombre_razon_social
        LIMIT 50`,
      [texto ?? null],
    );
    return filas.map((f) => ({
      id: Number(f.id),
      nombre: String(f.nombre_razon_social),
      documento: (f.numero_documento as string | null) ?? null,
    }));
  }
}
