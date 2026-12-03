import type { DataSource, EntityManager } from 'typeorm';
import {
  calcularSemaforo,
  type Categoria,
  type DatosCategoria,
  type DatosProductoNuevo,
  type Subcategoria,
  type TipoCategoria,
  type TipoDestino,
} from '../../dominio/inventario/Inventario';
import type {
  ConsultaInventario,
  Destinatario,
  FilaAlerta,
  FilaCategoria,
  FilaMovimiento,
  FilaProducto,
  NuevoMovimiento,
  ProductoStock,
  RepositorioInventario,
} from '../../dominio/inventario/repositorios';
import type { EstadoAlerta } from '../../dominio/inventario/AlertasStock';
import { traducirErrorBD } from '../erroresBD';

type Fila = Record<string, unknown>;

const aCategoria = (f: Fila): Categoria => ({
  id: Number(f.id),
  nombre: String(f.nombre),
  tipo: f.tipo as TipoCategoria,
  subcategoria: (f.subcategoria as Subcategoria | null) ?? null,
  descripcion: (f.descripcion as string | null) ?? null,
  version: Number(f.version),
});

/** Implementación de MOD-03 con PostgreSQL (misma transacción que la Unidad de Trabajo). */
export class RepositorioInventarioTypeORM implements RepositorioInventario {
  constructor(private readonly em: EntityManager) {}

  // ---------------------------------------------------------- Categorías

  async existeNombreCategoria(nombre: string, excluirId?: number): Promise<boolean> {
    const filas: Fila[] = await this.em.query(
      `SELECT 1 FROM tab_categoria WHERE LOWER(nombre) = LOWER($1) AND ($2::int IS NULL OR id <> $2) LIMIT 1`,
      [nombre, excluirId ?? null],
    );
    return filas.length > 0;
  }

  async registrarCategoria(d: DatosCategoria): Promise<number> {
    try {
      const [f]: Fila[] = await this.em.query(
        `INSERT INTO tab_categoria (nombre, tipo, subcategoria, descripcion) VALUES ($1, $2, $3, $4) RETURNING id`,
        [d.nombre, d.tipo, d.subcategoria, d.descripcion],
      );
      return Number(f.id);
    } catch (error) {
      throw traducirErrorBD(error); // dos registros simultáneos del mismo nombre -> MSG-106
    }
  }

  async bloquearCategoria(id: number): Promise<Categoria | null> {
    const [f]: Fila[] = await this.em.query(`SELECT * FROM tab_categoria WHERE id = $1 FOR UPDATE`, [id]);
    return f ? aCategoria(f) : null;
  }

  async obtenerCategoria(id: number): Promise<Categoria | null> {
    const [f]: Fila[] = await this.em.query(`SELECT * FROM tab_categoria WHERE id = $1 FOR SHARE`, [id]);
    return f ? aCategoria(f) : null;
  }

  async actualizarCategoria(id: number, d: DatosCategoria): Promise<number> {
    try {
      // Con UPDATE ... RETURNING, el driver de PostgreSQL devuelve [filas, cantidad].
      const [[f]]: [Fila[], number] = await this.em.query(
        `UPDATE tab_categoria
            SET nombre = $2, tipo = $3, subcategoria = $4, descripcion = $5, version = version + 1
          WHERE id = $1
      RETURNING version`,
        [id, d.nombre, d.tipo, d.subcategoria, d.descripcion],
      );
      return Number(f.version);
    } catch (error) {
      throw traducirErrorBD(error);
    }
  }

  async contarProductosDeCategoria(id: number): Promise<number> {
    const [f]: Fila[] = await this.em.query(`SELECT COUNT(*) AS n FROM tab_producto WHERE categoria_id = $1`, [id]);
    return Number(f.n);
  }

  async eliminarCategoria(id: number): Promise<void> {
    try {
      await this.em.query(`DELETE FROM tab_categoria WHERE id = $1`, [id]);
    } catch (error) {
      throw traducirErrorBD(error); // FK: se registró un producto en esta categoría a la vez
    }
  }

  // ---------------------------------------------------------- Productos

  async existeCodigoBarras(codigo: string): Promise<boolean> {
    const filas: Fila[] = await this.em.query(`SELECT 1 FROM tab_producto WHERE codigo_barras = $1 LIMIT 1`, [codigo]);
    return filas.length > 0;
  }

  async registrarProducto(d: DatosProductoNuevo): Promise<{ id: number; codigo: string }> {
    try {
      const [f]: Fila[] = await this.em.query(
        `INSERT INTO tab_producto (nombre, descripcion, categoria_id, codigo_barras, stock_actual, precio_venta)
         VALUES ($1, $2, $3, $4, 0, $5)
         RETURNING id, codigo`,
        [d.nombre, d.descripcion, d.categoriaId, d.codigoBarras, d.precioVenta],
      );
      return { id: Number(f.id), codigo: String(f.codigo) };
    } catch (error) {
      throw traducirErrorBD(error); // código de barras tomado a la vez por otro usuario
    }
  }

  async configurarUmbral(productoId: number, umbral: number): Promise<void> {
    // RN-INV-09: un único umbral activo por producto (INSERT o UPDATE).
    await this.em.query(
      `INSERT INTO tab_umbral_stock (producto_id, umbral) VALUES ($1, $2)
       ON CONFLICT (producto_id) DO UPDATE SET umbral = EXCLUDED.umbral, activo = TRUE, actualizado = NOW()`,
      [productoId, umbral],
    );
  }

  async bloquearProducto(id: number): Promise<ProductoStock | null> {
    const [f]: Fila[] = await this.em.query(
      `SELECT p.id, p.codigo, p.nombre, p.stock_actual, p.precio_venta,
              (SELECT u.umbral FROM tab_umbral_stock u WHERE u.producto_id = p.id AND u.activo) AS umbral
         FROM tab_producto p
        WHERE p.id = $1
          FOR UPDATE OF p`,
      [id],
    );
    if (!f) return null;
    return {
      id: Number(f.id),
      codigo: String(f.codigo),
      nombre: String(f.nombre),
      stockActual: Number(f.stock_actual),
      umbral: f.umbral == null ? null : Number(f.umbral),
      precioVenta: Number(f.precio_venta),
    };
  }

  async fijarStock(productoId: number, nuevoStock: number): Promise<void> {
    await this.em.query(`UPDATE tab_producto SET stock_actual = $2 WHERE id = $1`, [productoId, nuevoStock]);
  }

  async registrarMovimiento(m: NuevoMovimiento): Promise<number> {
    const [f]: Fila[] = await this.em.query(
      `INSERT INTO tab_movimiento_producto
              (producto_id, tipo, cantidad, stock_resultante, destino_tipo, destino_id, destino_nombre, observacion,
               usuario_id, orden_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id`,
      [
        m.productoId,
        m.tipo,
        m.cantidad,
        m.stockResultante,
        m.destino?.tipo ?? null,
        m.destino?.id ?? null,
        m.destino?.nombre ?? null,
        m.observacion,
        m.usuarioId,
        m.ordenId ?? null,
      ],
    );
    return Number(f.id);
  }

  async obtenerDestinatario(tipo: TipoDestino, id: number): Promise<string | null> {
    const [f]: Fila[] =
      tipo === 'MECANICO'
        ? await this.em.query(
            `SELECT u.nombre_completo AS nombre
               FROM tab_usuario u JOIN tab_perfil_permiso p ON p.id = u.perfil_id
              WHERE u.id = $1 AND p.rol_asociado = 'MECANICO' AND u.estado = 'ACTIVA'`,
            [id],
          )
        : await this.em.query(
            `SELECT nombre_razon_social AS nombre FROM tab_cliente WHERE id = $1 AND estado = 'ACTIVO' FOR SHARE`,
            [id],
          );
    return f ? String(f.nombre) : null;
  }

  async hayAlertaActiva(productoId: number): Promise<boolean> {
    const filas: Fila[] = await this.em.query(
      `SELECT 1 FROM tab_alerta_stock WHERE producto_id = $1 AND estado = 'ACTIVA'`,
      [productoId],
    );
    return filas.length > 0;
  }

  async generarAlerta(productoId: number, stock: number, umbral: number): Promise<void> {
    // El índice parcial uq_alerta_activa_producto impide dos activas aunque falle el bloqueo del producto.
    await this.em.query(
      `INSERT INTO tab_alerta_stock (producto_id, stock, umbral) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
      [productoId, stock, umbral],
    );
  }

  async resolverAlerta(productoId: number): Promise<void> {
    await this.em.query(
      `UPDATE tab_alerta_stock SET estado = 'RESUELTA', fecha_resolucion = NOW()
        WHERE producto_id = $1 AND estado = 'ACTIVA'`,
      [productoId],
    );
  }
}

// ---------------------------------------------------------------- Lecturas

const SELECT_PRODUCTO = `
  SELECT p.id, p.codigo, p.nombre, p.descripcion, p.categoria_id, p.codigo_barras, p.stock_actual, p.precio_venta,
         c.nombre AS categoria, c.tipo AS tipo_categoria, c.subcategoria,
         u.umbral
    FROM tab_producto p
    JOIN tab_categoria c ON c.id = p.categoria_id
LEFT JOIN tab_umbral_stock u ON u.producto_id = p.id AND u.activo`;

const aProducto = (f: Fila): FilaProducto => {
  const stock = Number(f.stock_actual);
  const umbral = f.umbral == null ? null : Number(f.umbral);
  return {
    id: Number(f.id),
    codigo: String(f.codigo),
    nombre: String(f.nombre),
    descripcion: (f.descripcion as string | null) ?? null,
    categoriaId: Number(f.categoria_id),
    categoria: String(f.categoria),
    tipoProducto: (f.subcategoria as Subcategoria | null) ?? null,
    tipoCategoria: f.tipo_categoria as TipoCategoria,
    codigoBarras: (f.codigo_barras as string | null) ?? null,
    stockActual: stock,
    stockMinimo: umbral,
    semaforo: calcularSemaforo(stock, umbral),
    precioVenta: Number(f.precio_venta),
  };
};

export class ConsultaInventarioTypeORM implements ConsultaInventario {
  constructor(private readonly ds: DataSource) {}

  async listarCategorias(): Promise<FilaCategoria[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT c.*, (SELECT COUNT(*) FROM tab_producto p WHERE p.categoria_id = c.id) AS productos
         FROM tab_categoria c
     ORDER BY c.tipo, c.nombre`,
    );
    return filas.map((f) => ({ ...aCategoria(f), productos: Number(f.productos) }));
  }

  async listarProductos(filtro: { texto?: string; categoriaId?: number }): Promise<FilaProducto[]> {
    const filas: Fila[] = await this.ds.query(
      `${SELECT_PRODUCTO}
        WHERE ($2::int IS NULL OR p.categoria_id = $2)
          AND ($1::text IS NULL
               OR p.nombre ILIKE '%' || $1 || '%'
               OR p.codigo ILIKE $1 || '%'
               OR p.codigo_barras = $1)
     ORDER BY p.nombre
        LIMIT 300`,
      [filtro.texto ?? null, filtro.categoriaId ?? null],
    );
    return filas.map(aProducto);
  }

  async kardex(productoId: number): Promise<{ producto: FilaProducto; movimientos: FilaMovimiento[] } | null> {
    const [f]: Fila[] = await this.ds.query(`${SELECT_PRODUCTO} WHERE p.id = $1`, [productoId]);
    if (!f) return null;
    // RN-INV-05: se ordena por id (asignado con el producto bloqueado); fecha es el inicio de la transacción.
    const movimientos: Fila[] = await this.ds.query(
      `SELECT m.id, m.fecha, m.tipo, m.cantidad, m.stock_resultante, m.destino_tipo, m.destino_nombre,
              m.observacion, u.nombre_completo AS usuario, os.nro_orden
         FROM tab_movimiento_producto m
         JOIN tab_usuario u ON u.id = m.usuario_id
    LEFT JOIN tab_os os     ON os.id = m.orden_id
        WHERE m.producto_id = $1
     ORDER BY m.id DESC`,
      [productoId],
    );
    return {
      producto: aProducto(f),
      movimientos: movimientos.map((m) => ({
        id: Number(m.id),
        fecha: new Date(m.fecha as string).toISOString(),
        tipo: m.tipo as 'ENTRADA' | 'SALIDA',
        cantidad: Number(m.cantidad),
        stockResultante: Number(m.stock_resultante),
        destinoTipo: (m.destino_tipo as TipoDestino | null) ?? null,
        destino: (m.destino_nombre as string | null) ?? null,
        ordenServicio: (m.nro_orden as string | null) ?? null,
        observacion: (m.observacion as string | null) ?? null,
        usuario: String(m.usuario),
      })),
    };
  }

  async destinatarios(tipo: TipoDestino): Promise<Destinatario[]> {
    const filas: Fila[] =
      tipo === 'MECANICO'
        ? await this.ds.query(
            `SELECT u.id, u.nombre_completo AS nombre
               FROM tab_usuario u JOIN tab_perfil_permiso p ON p.id = u.perfil_id
              WHERE p.rol_asociado = 'MECANICO' AND u.estado = 'ACTIVA'
           ORDER BY u.nombre_completo`,
          )
        : await this.ds.query(
            `SELECT id, nombre_razon_social AS nombre FROM tab_cliente WHERE estado = 'ACTIVO' ORDER BY nombre_razon_social`,
          );
    return filas.map((f) => ({ id: Number(f.id), nombre: String(f.nombre) }));
  }

  async listarAlertas(): Promise<FilaAlerta[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT a.id, a.producto_id, p.nombre, a.stock, a.umbral, a.fecha_generacion, a.fecha_resolucion, a.estado
         FROM tab_alerta_stock a JOIN tab_producto p ON p.id = a.producto_id
     ORDER BY a.id DESC
        LIMIT 200`,
    );
    return filas.map((f) => ({
      id: Number(f.id),
      productoId: Number(f.producto_id),
      producto: String(f.nombre),
      stock: Number(f.stock),
      umbral: Number(f.umbral),
      fechaGeneracion: new Date(f.fecha_generacion as string).toISOString(),
      fechaResolucion: f.fecha_resolucion ? new Date(f.fecha_resolucion as string).toISOString() : null,
      estado: f.estado as EstadoAlerta,
    }));
  }
}
