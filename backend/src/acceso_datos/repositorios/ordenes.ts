import type { DataSource, EntityManager } from 'typeorm';
import type { EstadoOrden, OrdenParaConformidad } from '../../dominio/ordenes/OrdenServicio';
import type { OrdenParaEliminacion } from '../../dominio/ordenes/EliminacionOrden';
import type { OrdenParaVinculacion } from '../../dominio/ordenes/VinculacionComprobante';
import type {
  ConsultaConformidades,
  ConsultaOrdenes,
  ConformidadBloqueada,
  DetalleConformidad,
  FiltroConformidades,
  DetalleOrden,
  DetalleVinculacion,
  FilaConformidad,
  FilaOrden,
  FilaRepuestoOrden,
  OpcionRepuesto,
  OrdenParaEdicion,
  OrdenPorVincular,
  ItemServicio,
  NuevaConformidad,
  OrdenApta,
  RepositorioConformidades,
  RepositorioHistorialOrden,
  RepositorioOrdenesServicio,
  RepositorioRepuestosOrden,
  ResumenOrden,
} from '../../dominio/ordenes/repositorios';
import { traducirErrorBD } from '../erroresBD';

/*
 * MOD-02: estos repositorios usan consultas SQL parametrizadas a través del
 * EntityManager de TypeORM (misma transacción), porque necesitan JOIN, bloqueo
 * FOR UPDATE y RETURNING que se leen mejor en SQL que con el query builder.
 */

type Fila = Record<string, unknown>;

const aItem = (f: Fila): ItemServicio => ({
  tipoItem: f.tipo_item as ItemServicio['tipoItem'],
  descripcion: String(f.descripcion),
  cantidad: Number(f.cantidad),
  subtotal: Number(f.subtotal),
});

const SQL_ITEMS = `SELECT tipo_item, descripcion, cantidad, subtotal
                     FROM tab_dp WHERE proforma_id = $1
                 ORDER BY tipo_item DESC, id`;

export class RepositorioOrdenesServicioTypeORM implements RepositorioOrdenesServicio {
  constructor(private readonly em: EntityManager) {}

  async bloquearParaConformidad(ordenId: number): Promise<OrdenParaConformidad | null> {
    // FOR UPDATE OF os: bloquea solo la fila de la orden hasta el COMMIT/ROLLBACK.
    const [f]: Fila[] = await this.em.query(
      `SELECT os.id, os.nro_orden, os.estado,
              p.id AS proforma_id, p.estado AS estado_proforma, p.total AS total_proforma,
              EXISTS (SELECT 1 FROM tab_cs cs WHERE cs.orden_id = os.id) AS tiene_conformidad
         FROM tab_os os
    LEFT JOIN LATERAL (SELECT * FROM tab_p WHERE orden_id = os.id ORDER BY fecha DESC LIMIT 1) p ON TRUE
        WHERE os.id = $1
          FOR UPDATE OF os`,
      [ordenId],
    );
    if (!f) return null;
    return {
      id: Number(f.id),
      nroOrden: String(f.nro_orden),
      estado: f.estado as EstadoOrden,
      proformaId: f.proforma_id == null ? null : Number(f.proforma_id),
      estadoProforma: (f.estado_proforma as string | null) ?? null,
      totalProforma: f.total_proforma == null ? null : Number(f.total_proforma),
      tieneConformidad: Boolean(f.tiene_conformidad),
    };
  }

  async itemsDeProforma(proformaId: number): Promise<ItemServicio[]> {
    const filas: Fila[] = await this.em.query(SQL_ITEMS, [proformaId]);
    return filas.map(aItem);
  }

  async cambiarEstado(ordenId: number, nuevo: EstadoOrden): Promise<void> {
    await this.em.query(`UPDATE tab_os SET estado = $2, version = version + 1 WHERE id = $1`, [ordenId, nuevo]);
  }

  async bloquearParaEdicion(ordenId: number): Promise<OrdenParaEdicion | null> {
    const [f]: Fila[] = await this.em.query(
      `SELECT os.id, os.nro_orden, os.estado, os.version, os.cliente_id, os.moto_id, m.placa,
              EXISTS (SELECT 1 FROM tab_cs cs WHERE cs.orden_id = os.id) AS tiene_conformidad
         FROM tab_os os JOIN tab_moto m ON m.id = os.moto_id
        WHERE os.id = $1
          FOR UPDATE OF os`,
      [ordenId],
    );
    if (!f) return null;
    return {
      id: Number(f.id),
      nroOrden: String(f.nro_orden),
      estado: f.estado as EstadoOrden,
      version: Number(f.version),
      clienteId: Number(f.cliente_id),
      motoId: Number(f.moto_id),
      placa: (f.placa as string | null) ?? null,
      tieneConformidad: Boolean(f.tiene_conformidad),
    };
  }

  async bloquearParaEliminacion(ordenId: number): Promise<OrdenParaEliminacion | null> {
    const [f]: Fila[] = await this.em.query(
      `SELECT os.id, os.nro_orden, os.estado, os.comprobante_id, c.nombre_razon_social AS cliente, m.placa,
              (SELECT COUNT(*) FROM tab_cs cs WHERE cs.orden_id = os.id) AS conformidades,
              (SELECT COUNT(*) FROM tab_dor d WHERE d.orden_id = os.id) AS repuestos,
              (SELECT COUNT(*) FROM tab_p p WHERE p.orden_id = os.id) AS proformas
         FROM tab_os os
         JOIN tab_cliente c ON c.id = os.cliente_id
         JOIN tab_moto m    ON m.id = os.moto_id
        WHERE os.id = $1
          FOR UPDATE OF os`,
      [ordenId],
    );
    if (!f) return null;
    return {
      id: Number(f.id),
      nroOrden: String(f.nro_orden),
      estado: f.estado as EstadoOrden,
      cliente: String(f.cliente),
      placa: (f.placa as string | null) ?? null,
      conformidades: Number(f.conformidades),
      repuestos: Number(f.repuestos),
      proformas: Number(f.proformas),
      comprobanteId: f.comprobante_id == null ? null : Number(f.comprobante_id),
    };
  }

  async eliminar(ordenId: number): Promise<void> {
    await this.em.query(`DELETE FROM tab_os WHERE id = $1`, [ordenId]);
  }

  async actualizarDatos(ordenId: number, d: { tipoServicio: string; descripcion: string; estado: EstadoOrden }) {
    const [[f]]: [Fila[], number] = await this.em.query(
      `UPDATE tab_os SET tipo_servicio = $2, descripcion = $3, estado = $4, version = version + 1
        WHERE id = $1
    RETURNING version`,
      [ordenId, d.tipoServicio, d.descripcion, d.estado],
    );
    return Number(f.version);
  }

  async bloquearParaVinculacion(ordenId: number): Promise<OrdenParaVinculacion | null> {
    const [f]: Fila[] = await this.em.query(
      `SELECT os.id, os.nro_orden, os.estado, os.cliente_id, os.comprobante_id,
              (SELECT COUNT(*) FROM tab_dp dp
                 JOIN tab_p p ON p.id = dp.proforma_id
                WHERE p.orden_id = os.id AND p.estado = 'APROBADA' AND dp.tipo_item = 'SERVICIO') AS servicios,
              (SELECT COUNT(*) FROM tab_dor d WHERE d.orden_id = os.id) AS repuestos
         FROM tab_os os
        WHERE os.id = $1
          FOR UPDATE OF os`,
      [ordenId],
    );
    if (!f) return null;
    return {
      id: Number(f.id),
      nroOrden: String(f.nro_orden),
      estado: f.estado as EstadoOrden,
      clienteId: Number(f.cliente_id),
      comprobanteId: f.comprobante_id == null ? null : Number(f.comprobante_id),
      servicios: Number(f.servicios),
      repuestos: Number(f.repuestos),
    };
  }

  async vincularComprobante(ordenId: number, comprobanteId: number, usuarioId: number): Promise<void> {
    try {
      await this.em.query(
        `UPDATE tab_os
            SET comprobante_id = $2, fecha_vinculacion = NOW(), usuario_vinculacion = $3,
                estado = 'ENTREGADO', version = version + 1
          WHERE id = $1`,
        [ordenId, comprobanteId, usuarioId],
      );
    } catch (error) {
      throw traducirErrorBD(error); // RN-TAL-17: el comprobante ya está vinculado a otra orden
    }
  }

  async ordenActivaDeMoto(motoId: number): Promise<string | null> {
    const [f]: Fila[] = await this.em.query(
      `SELECT nro_orden FROM tab_os WHERE moto_id = $1 AND estado IN ('RECEPCIONADO', 'EN_PROCESO') LIMIT 1`,
      [motoId],
    );
    return f ? String(f.nro_orden) : null;
  }

  async registrar(o: { clienteId: number; motoId: number; tipoServicio: string; descripcion: string }) {
    try {
      // nro_orden lo genera la BD con siguiente_nro_orden() (correlativo anual sin huecos).
      const [f]: Fila[] = await this.em.query(
        `INSERT INTO tab_os (tipo_servicio, descripcion, estado, cliente_id, moto_id)
         VALUES ($1, $2, 'RECEPCIONADO', $3, $4)
         RETURNING id, nro_orden, fecha_recepcion`,
        [o.tipoServicio, o.descripcion, o.clienteId, o.motoId],
      );
      return { id: Number(f.id), nroOrden: String(f.nro_orden), fechaRecepcion: f.fecha_recepcion as Date };
    } catch (error) {
      throw traducirErrorBD(error);
    }
  }
}

/** Consulta básica de órdenes (CU-TAL-02) y N.° referencial. */
export class ConsultaOrdenesTypeORM implements ConsultaOrdenes {
  constructor(private readonly ds: DataSource) {}

  async listar(filtro?: { texto?: string }): Promise<FilaOrden[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT os.id, os.nro_orden, os.fecha_recepcion, os.estado, os.tipo_servicio, os.descripcion,
              c.nombre_razon_social AS cliente, c.telefono, m.placa, m.modelo
         FROM tab_os os
         JOIN tab_cliente c ON c.id = os.cliente_id
         JOIN tab_moto m    ON m.id = os.moto_id
        WHERE $1::text IS NULL
           OR os.nro_orden           ILIKE '%' || $1 || '%'
           OR m.placa                ILIKE '%' || $1 || '%'
           OR c.nombre_razon_social  ILIKE '%' || $1 || '%'
     ORDER BY os.fecha_recepcion DESC
        LIMIT 200`,
      [filtro?.texto ?? null],
    );
    return filas.map((f) => ({
      id: Number(f.id),
      nroOrden: String(f.nro_orden),
      fechaRecepcion: f.fecha_recepcion as Date,
      estado: f.estado as EstadoOrden,
      tipoServicio: String(f.tipo_servicio),
      descripcion: String(f.descripcion),
      cliente: String(f.cliente),
      telefono: (f.telefono as string | null) ?? null,
      placa: (f.placa as string | null) ?? null,
      modelo: (f.modelo as string | null) ?? null,
    }));
  }

  async porVincular(): Promise<OrdenPorVincular[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT os.id, os.nro_orden, c.nombre_razon_social AS cliente, m.placa,
              EXISTS (SELECT 1 FROM tab_comprobante_oficial co
                       WHERE co.tipo_transaccion = 'ORDEN_SERVICIO' AND co.transaccion_id = os.id
                         AND co.estado = 'EMITIDO') AS comprobante_emitido
         FROM tab_os os
         JOIN tab_cliente c ON c.id = os.cliente_id
         JOIN tab_moto m    ON m.id = os.moto_id
        WHERE os.estado = 'FINALIZADO' AND os.comprobante_id IS NULL
     ORDER BY os.fecha_recepcion`,
    );
    return filas.map((f) => ({
      id: Number(f.id),
      nroOrden: String(f.nro_orden),
      cliente: String(f.cliente),
      placa: (f.placa as string | null) ?? null,
      comprobanteEmitido: Boolean(f.comprobante_emitido),
    }));
  }

  async detalleVinculacion(ordenId: number): Promise<DetalleVinculacion | null> {
    const [f]: Fila[] = await this.ds.query(
      `SELECT os.id, os.nro_orden, os.estado, os.comprobante_id, os.fecha_vinculacion,
              c.nombre_razon_social, c.tipo_documento, c.numero_documento, c.telefono,
              m.placa, m.modelo, m.color
         FROM tab_os os
         JOIN tab_cliente c ON c.id = os.cliente_id
         JOIN tab_moto m    ON m.id = os.moto_id
        WHERE os.id = $1`,
      [ordenId],
    );
    if (!f) return null;
    const servicios: Fila[] = await this.ds.query(
      `SELECT dp.descripcion, dp.cantidad, dp.subtotal
         FROM tab_dp dp JOIN tab_p p ON p.id = dp.proforma_id
        WHERE p.orden_id = $1 AND p.estado = 'APROBADA' AND dp.tipo_item = 'SERVICIO'
     ORDER BY dp.id`,
      [ordenId],
    );
    return {
      orden: {
        id: Number(f.id),
        nroOrden: String(f.nro_orden),
        estado: f.estado as EstadoOrden,
        comprobanteId: f.comprobante_id == null ? null : Number(f.comprobante_id),
        fechaVinculacion: (f.fecha_vinculacion as Date | null) ?? null,
      },
      cliente: {
        nombre: String(f.nombre_razon_social),
        tipoDocumento: (f.tipo_documento as string | null) ?? null,
        numeroDocumento: (f.numero_documento as string | null) ?? null,
        telefono: (f.telefono as string | null) ?? null,
      },
      vehiculo: {
        placa: (f.placa as string | null) ?? null,
        modelo: (f.modelo as string | null) ?? null,
        color: (f.color as string | null) ?? null,
      },
      servicios: servicios.map((s) => ({
        descripcion: String(s.descripcion),
        cantidad: Number(s.cantidad),
        subtotal: Number(s.subtotal),
      })),
      repuestos: await this.repuestos(ordenId),
    };
  }

  async repuestos(ordenId: number): Promise<FilaRepuestoOrden[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT d.producto_id, p.codigo, p.nombre, d.cantidad, d.precio_unitario, d.subtotal,
              d.fecha_registro, u.nombre_completo AS usuario
         FROM tab_dor d
         JOIN tab_producto p ON p.id = d.producto_id
         JOIN tab_usuario u  ON u.id = d.usuario_id
        WHERE d.orden_id = $1
     ORDER BY d.fecha_registro, d.id`,
      [ordenId],
    );
    return filas.map((f) => ({
      productoId: Number(f.producto_id),
      codigo: String(f.codigo),
      nombre: String(f.nombre),
      cantidad: Number(f.cantidad),
      precioUnitario: Number(f.precio_unitario),
      subtotal: Number(f.subtotal),
      fechaRegistro: f.fecha_registro as Date,
      usuario: String(f.usuario),
    }));
  }

  async catalogoRepuestos(texto?: string): Promise<OpcionRepuesto[]> {
    // Solo productos de almacén: categorías de Repuestos o Accesorios (RN-INV-01).
    const filas: Fila[] = await this.ds.query(
      `SELECT p.id, p.codigo, p.nombre, p.codigo_barras, p.stock_actual, p.precio_venta, c.nombre AS categoria
         FROM tab_producto p
         JOIN tab_categoria c ON c.id = p.categoria_id
        WHERE c.tipo IN ('REPUESTOS', 'ACCESORIOS')
          AND ($1::text IS NULL
               OR p.nombre ILIKE '%' || $1 || '%'
               OR p.codigo ILIKE $1 || '%'
               OR p.codigo_barras = $1)
     ORDER BY p.nombre
        LIMIT 300`,
      [texto ?? null],
    );
    return filas.map((f) => ({
      id: Number(f.id),
      codigo: String(f.codigo),
      nombre: String(f.nombre),
      categoria: String(f.categoria),
      codigoBarras: (f.codigo_barras as string | null) ?? null,
      stockActual: Number(f.stock_actual),
      precioVenta: Number(f.precio_venta),
    }));
  }

  async detalle(ordenId: number): Promise<DetalleOrden | null> {
    const [f]: Fila[] = await this.ds.query(
      `SELECT os.id, os.nro_orden, os.fecha_recepcion, os.estado, os.tipo_servicio, os.descripcion, os.version,
              c.nombre_razon_social AS cliente, c.telefono, m.placa, m.modelo, m.color,
              cs.nro_conformidad, cs.fecha_emision AS fecha_conformidad
         FROM tab_os os
         JOIN tab_cliente c ON c.id = os.cliente_id
         JOIN tab_moto m    ON m.id = os.moto_id
    LEFT JOIN tab_cs cs     ON cs.orden_id = os.id
        WHERE os.id = $1`,
      [ordenId],
    );
    if (!f) return null;
    const historial: Fila[] = await this.ds.query(
      `SELECT t.estado_anterior, t.estado_nuevo, t.fecha_hora, u.nombre_completo
         FROM tab_trazabilidad t JOIN tab_usuario u ON u.id = t.usuario_id
        WHERE t.orden_id = $1
     ORDER BY t.fecha_hora, t.id`,
      [ordenId],
    );
    return {
      id: Number(f.id),
      nroOrden: String(f.nro_orden),
      fechaRecepcion: f.fecha_recepcion as Date,
      estado: f.estado as EstadoOrden,
      tipoServicio: String(f.tipo_servicio),
      descripcion: String(f.descripcion),
      cliente: String(f.cliente),
      telefono: (f.telefono as string | null) ?? null,
      placa: (f.placa as string | null) ?? null,
      modelo: (f.modelo as string | null) ?? null,
      color: (f.color as string | null) ?? null,
      conformidad: f.nro_conformidad
        ? { nroConformidad: String(f.nro_conformidad), fechaEmision: f.fecha_conformidad as Date }
        : null,
      version: Number(f.version),
      historial: historial.map((h) => ({
        estadoAnterior: (h.estado_anterior as EstadoOrden | null) ?? null,
        estadoNuevo: h.estado_nuevo as EstadoOrden,
        usuario: String(h.nombre_completo),
        fechaHora: h.fecha_hora as Date,
      })),
    };
  }

  async proximoNumero(): Promise<string> {
    const [f]: Fila[] = await this.ds.query(
      `SELECT EXTRACT(YEAR FROM NOW())::INT AS anio,
              COALESCE((SELECT ultimo_numero FROM tab_correlativo_anual
                         WHERE entidad = 'ORDEN_SERVICIO' AND anio = EXTRACT(YEAR FROM NOW())::INT), 0) + 1 AS n`,
    );
    const n = String(f.n);
    return `ORD-${f.anio}-${n.padStart(4, '0')}`;
  }
}

export class RepositorioHistorialOrdenTypeORM implements RepositorioHistorialOrden {
  constructor(private readonly em: EntityManager) {}

  async registrar(e: { ordenId: number; anterior: EstadoOrden; nuevo: EstadoOrden; usuarioId: number }) {
    await this.em.query(
      `INSERT INTO tab_trazabilidad (orden_id, estado_anterior, estado_nuevo, usuario_id) VALUES ($1, $2, $3, $4)`,
      [e.ordenId, e.anterior, e.nuevo, e.usuarioId],
    );
  }
}

/** ILA-0005: tab_DOR, en la misma transacción que el descuento de stock. */
export class RepositorioRepuestosOrdenTypeORM implements RepositorioRepuestosOrden {
  constructor(private readonly em: EntityManager) {}

  async imputar(d: { ordenId: number; productoId: number; cantidad: number; precioUnitario: number; usuarioId: number }) {
    // La orden está bloqueada (FOR UPDATE) por el caso de uso: no hay dos INSERT
    // simultáneos del mismo renglón. ON CONFLICT suma la cantidad y conserva el precio.
    const [f]: Fila[] = await this.em.query(
      `INSERT INTO tab_dor (orden_id, producto_id, cantidad, precio_unitario, usuario_id)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (orden_id, producto_id)
          DO UPDATE SET cantidad = tab_dor.cantidad + EXCLUDED.cantidad
       RETURNING cantidad, precio_unitario`,
      [d.ordenId, d.productoId, d.cantidad, d.precioUnitario, d.usuarioId],
    );
    return { cantidadTotal: Number(f.cantidad), precioUnitario: Number(f.precio_unitario) };
  }

  async bloquearDetalle(ordenId: number) {
    const filas: Fila[] = await this.em.query(
      `SELECT producto_id, cantidad, precio_unitario FROM tab_dor WHERE orden_id = $1 ORDER BY producto_id FOR UPDATE`,
      [ordenId],
    );
    return filas.map((f) => ({
      productoId: Number(f.producto_id),
      cantidad: Number(f.cantidad),
      precioUnitario: Number(f.precio_unitario),
    }));
  }

  async actualizarCantidad(ordenId: number, productoId: number, cantidad: number) {
    await this.em.query(`UPDATE tab_dor SET cantidad = $3 WHERE orden_id = $1 AND producto_id = $2`, [
      ordenId,
      productoId,
      cantidad,
    ]);
  }

  async eliminar(ordenId: number, productoId: number) {
    await this.em.query(`DELETE FROM tab_dor WHERE orden_id = $1 AND producto_id = $2`, [ordenId, productoId]);
  }
}

const aFilaConformidad = (f: Fila): FilaConformidad => ({
  id: Number(f.id),
  nroConformidad: String(f.nro_conformidad),
  fechaEmision: f.fecha_emision as Date,
  nroOrden: String(f.nro_orden),
  placa: (f.placa as string | null) ?? null,
  cliente: String(f.cliente),
  kilometraje: Number(f.kilometraje),
  precioTotal: Number(f.precio_total),
});

export class RepositorioConformidadesTypeORM implements RepositorioConformidades {
  constructor(private readonly em: EntityManager) {}

  async bloquear(conformidadId: number): Promise<ConformidadBloqueada | null> {
    const [f]: Fila[] = await this.em.query(
      `SELECT cs.id, cs.nro_conformidad, cs.version, os.id AS orden_id, os.nro_orden, os.estado, os.comprobante_id
         FROM tab_cs cs JOIN tab_os os ON os.id = cs.orden_id
        WHERE cs.id = $1
          FOR UPDATE OF cs, os`,
      [conformidadId],
    );
    if (!f) return null;
    return {
      id: Number(f.id),
      nroConformidad: String(f.nro_conformidad),
      version: Number(f.version),
      ordenId: Number(f.orden_id),
      nroOrden: String(f.nro_orden),
      estadoOrden: f.estado as EstadoOrden,
      comprobanteId: f.comprobante_id == null ? null : Number(f.comprobante_id),
    };
  }

  async actualizar(conformidadId: number, d: { kilometraje: number; observaciones: string | null }): Promise<number> {
    const [[f]]: [Fila[], number] = await this.em.query(
      `UPDATE tab_cs SET kilometraje = $2, observaciones = $3, version = version + 1
        WHERE id = $1
    RETURNING version`,
      [conformidadId, d.kilometraje, d.observaciones],
    );
    return Number(f.version);
  }

  async eliminar(conformidadId: number): Promise<void> {
    await this.em.query(`DELETE FROM tab_cs WHERE id = $1`, [conformidadId]);
  }

  async guardar(c: NuevaConformidad) {
    try {
      const [f]: Fila[] = await this.em.query(
        `INSERT INTO tab_cs (orden_id, proforma_id, kilometraje, trabajos_realizados, insumos_empleados,
                             precio_total, firma_cliente, usuario_id)
              VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           RETURNING id, nro_conformidad, fecha_emision`,
        [
          c.ordenId,
          c.proformaId,
          c.kilometraje,
          c.trabajosRealizados,
          c.insumosEmpleados,
          c.precioTotal,
          c.firmaPng,
          c.usuarioId,
        ],
      );
      return { id: Number(f.id), nroConformidad: String(f.nro_conformidad), fechaEmision: f.fecha_emision as Date };
    } catch (error) {
      throw traducirErrorBD(error);
    }
  }
}

/** Consultas de solo lectura de INT-075. */
export class ConsultaConformidadesTypeORM implements ConsultaConformidades {
  constructor(private readonly ds: DataSource) {}

  async ordenesAptas(): Promise<OrdenApta[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT os.id, os.nro_orden, os.estado, m.placa, c.nombre_razon_social AS cliente
         FROM tab_os os
         JOIN tab_moto m    ON m.id = os.moto_id
         JOIN tab_cliente c ON c.id = os.cliente_id
        WHERE os.estado IN ('EN_PROCESO', 'POR_ENTREGAR')
          AND EXISTS (SELECT 1 FROM tab_p p WHERE p.orden_id = os.id AND p.estado = 'APROBADA')
          AND NOT EXISTS (SELECT 1 FROM tab_cs cs WHERE cs.orden_id = os.id)
     ORDER BY os.fecha_recepcion`,
    );
    return filas.map((f) => ({
      id: Number(f.id),
      nroOrden: String(f.nro_orden),
      estado: f.estado as EstadoOrden,
      placa: (f.placa as string | null) ?? null,
      cliente: String(f.cliente),
    }));
  }

  async resumenOrden(ordenId: number): Promise<ResumenOrden | null> {
    // "Consulta atómica" (paso 5): ambas lecturas en una transacción REPEATABLE READ
    // para que vean la misma fotografía de los datos.
    return this.ds.transaction('REPEATABLE READ', async (em) => {
      const [f]: Fila[] = await em.query(
        `SELECT os.id, os.nro_orden, os.estado, os.tipo_servicio, os.descripcion,
                c.tipo_documento, c.numero_documento, c.nombre_razon_social, c.telefono,
                m.placa, m.marca, m.modelo, m.anio, m.color,
                p.id AS proforma_id, p.total
           FROM tab_os os
           JOIN tab_cliente c ON c.id = os.cliente_id
           JOIN tab_moto m    ON m.id = os.moto_id
      LEFT JOIN LATERAL (SELECT * FROM tab_p WHERE orden_id = os.id ORDER BY fecha DESC LIMIT 1) p ON TRUE
          WHERE os.id = $1`,
        [ordenId],
      );
      if (!f) return null;
      const items: Fila[] = f.proforma_id ? await em.query(SQL_ITEMS, [f.proforma_id]) : [];
      return {
        orden: {
          id: Number(f.id),
          nroOrden: String(f.nro_orden),
          estado: f.estado as EstadoOrden,
          tipoServicio: String(f.tipo_servicio),
          descripcion: String(f.descripcion),
        },
        cliente: {
          tipoDocumento: (f.tipo_documento as string | null) ?? 'Sin documento',
          numeroDocumento: (f.numero_documento as string | null) ?? '',
          nombre: String(f.nombre_razon_social),
          telefono: (f.telefono as string | null) ?? null,
        },
        vehiculo: {
          placa: (f.placa as string | null) ?? null,
          marca: String(f.marca),
          modelo: String(f.modelo),
          anio: Number(f.anio),
          color: String(f.color),
        },
        servicios: items.map(aItem),
        precioTotal: Number(f.total ?? 0),
      };
    });
  }

  async listar(filtro: FiltroConformidades = {}): Promise<FilaConformidad[]> {
    // ILA-0076: el rango incluye todo el día final (fecha_emision < hasta + 1 día).
    const filas: Fila[] = await this.ds.query(
      `SELECT cs.id, cs.nro_conformidad, cs.fecha_emision, os.nro_orden, m.placa,
              c.nombre_razon_social AS cliente, cs.kilometraje, cs.precio_total
         FROM tab_cs cs
         JOIN tab_os os     ON os.id = cs.orden_id
         JOIN tab_moto m    ON m.id = os.moto_id
         JOIN tab_cliente c ON c.id = os.cliente_id
        WHERE ($1::text IS NULL
               OR os.nro_orden ILIKE '%' || $1 || '%'
               OR m.placa ILIKE '%' || $1 || '%'
               OR c.nombre_razon_social ILIKE '%' || $1 || '%')
          AND ($2::date IS NULL OR cs.fecha_emision >= $2::date)
          AND ($3::date IS NULL OR cs.fecha_emision < $3::date + 1)
     ORDER BY cs.fecha_emision DESC
        LIMIT 200`,
      [filtro.texto ?? null, filtro.desde ?? null, filtro.hasta ?? null],
    );
    return filas.map(aFilaConformidad);
  }

  async detalle(conformidadId: number): Promise<DetalleConformidad | null> {
    const [f]: Fila[] = await this.ds.query(
      `SELECT cs.id, cs.nro_conformidad, cs.fecha_emision, os.id AS orden_id, os.nro_orden, os.comprobante_id, m.placa,
              c.nombre_razon_social AS cliente, cs.kilometraje, cs.precio_total, cs.version,
              cs.trabajos_realizados, cs.insumos_empleados, cs.observaciones, u.nombre_completo AS usuario
         FROM tab_cs cs
         JOIN tab_os os     ON os.id = cs.orden_id
         JOIN tab_moto m    ON m.id = os.moto_id
         JOIN tab_cliente c ON c.id = os.cliente_id
         JOIN tab_usuario u ON u.id = cs.usuario_id
        WHERE cs.id = $1`,
      [conformidadId],
    );
    if (!f) return null;
    return {
      ...aFilaConformidad(f),
      version: Number(f.version),
      ordenId: Number(f.orden_id),
      trabajosRealizados: String(f.trabajos_realizados),
      insumosEmpleados: String(f.insumos_empleados),
      observaciones: (f.observaciones as string | null) ?? null,
      usuario: String(f.usuario),
      eliminable: f.comprobante_id == null,
    };
  }

  async firma(conformidadId: number): Promise<Buffer | null> {
    const [f]: Fila[] = await this.ds.query(`SELECT firma_cliente FROM tab_cs WHERE id = $1`, [conformidadId]);
    return (f?.firma_cliente as Buffer | undefined) ?? null;
  }
}
