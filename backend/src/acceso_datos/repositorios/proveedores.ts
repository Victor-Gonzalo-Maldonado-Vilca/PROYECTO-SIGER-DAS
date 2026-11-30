import type { DataSource, EntityManager } from 'typeorm';
import type { CambiosProveedor, DatosProveedor, Proveedor } from '../../dominio/proveedores/Proveedor';
import type {
  ConsultaProveedores,
  FilaProveedor,
  RepositorioProveedores,
  Rubro,
} from '../../dominio/proveedores/repositorios';
import { traducirErrorBD } from '../erroresBD';

type Fila = Record<string, unknown>;

const SELECCION = `SELECT p.id, p.codigo, p.nombre, p.ruc, p.direccion, p.rubro_id, r.nombre AS rubro, p.contacto,
                          p.telefono, p.correo, p.precio_costo, p.precio_venta, p.version
                     FROM tab_proveedor p JOIN tab_rubro r ON r.id = p.rubro_id`;

const importe = (v: unknown) => (v == null ? null : Number(v));

const aProveedor = (f: Fila): FilaProveedor => ({
  id: Number(f.id),
  codigo: String(f.codigo),
  nombre: String(f.nombre),
  ruc: String(f.ruc),
  direccion: String(f.direccion),
  rubroId: Number(f.rubro_id),
  rubro: String(f.rubro),
  contacto: String(f.contacto),
  telefono: (f.telefono as string | null) ?? null,
  correo: (f.correo as string | null) ?? null,
  precioCosto: importe(f.precio_costo),
  precioVenta: importe(f.precio_venta),
  version: Number(f.version),
});

export class RepositorioProveedoresTypeORM implements RepositorioProveedores {
  constructor(private readonly em: EntityManager) {}

  async existeRuc(ruc: string): Promise<boolean> {
    const filas: Fila[] = await this.em.query(`SELECT 1 FROM tab_proveedor WHERE ruc = $1`, [ruc]);
    return filas.length > 0;
  }

  async existeRubro(rubroId: number): Promise<boolean> {
    const filas: Fila[] = await this.em.query(`SELECT 1 FROM tab_rubro WHERE id = $1`, [rubroId]);
    return filas.length > 0;
  }

  async registrar(d: DatosProveedor): Promise<{ id: number; codigo: string }> {
    try {
      const [f]: Fila[] = await this.em.query(
        `INSERT INTO tab_proveedor (nombre, ruc, direccion, rubro_id, contacto, telefono, correo)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, codigo`,
        [d.nombre, d.ruc, d.direccion, d.rubroId, d.contacto, d.telefono, d.correo],
      );
      return { id: Number(f.id), codigo: String(f.codigo) };
    } catch (error) {
      throw traducirErrorBD(error);
    }
  }

  async bloquear(proveedorId: number): Promise<Proveedor | null> {
    const [f]: Fila[] = await this.em.query(`${SELECCION} WHERE p.id = $1 FOR UPDATE OF p`, [proveedorId]);
    return f ? aProveedor(f) : null;
  }

  async actualizar(proveedorId: number, c: CambiosProveedor): Promise<number> {
    // Con UPDATE ... RETURNING, el driver de PostgreSQL devuelve [filas, cantidad].
    const [[f]]: [Fila[], number] = await this.em.query(
      `UPDATE tab_proveedor
          SET direccion = $2, rubro_id = $3, contacto = $4, telefono = $5, correo = $6,
              precio_costo = $7, precio_venta = $8, version = version + 1
        WHERE id = $1
    RETURNING version`,
      [proveedorId, c.direccion, c.rubroId, c.contacto, c.telefono, c.correo, c.precioCosto, c.precioVenta],
    );
    return Number(f.version);
  }

  // Ninguna tabla referencia a proveedores todavía: ampliar al crear la primera relación.
  async tieneOperacionesActivas(_proveedorId: number): Promise<boolean> {
    return false;
  }

  async eliminar(proveedorId: number): Promise<void> {
    await this.em.query(`DELETE FROM tab_proveedor WHERE id = $1`, [proveedorId]);
  }
}

export class ConsultaProveedoresTypeORM implements ConsultaProveedores {
  constructor(private readonly ds: DataSource) {}

  // strpos evita que % o _ del criterio actúen como comodines; id ASC = código ascendente.
  async listar(texto?: string): Promise<FilaProveedor[]> {
    const filas: Fila[] = await this.ds.query(
      `${SELECCION}
        WHERE $1::text IS NULL OR STRPOS(LOWER(p.nombre), LOWER($1)) > 0 OR STRPOS(p.ruc, $1) > 0
     ORDER BY p.id`,
      [texto ?? null],
    );
    return filas.map(aProveedor);
  }

  async detalle(proveedorId: number): Promise<FilaProveedor | null> {
    const [f]: Fila[] = await this.ds.query(`${SELECCION} WHERE p.id = $1`, [proveedorId]);
    return f ? aProveedor(f) : null;
  }

  async rubros(): Promise<Rubro[]> {
    const filas: Fila[] = await this.ds.query(`SELECT id, nombre FROM tab_rubro ORDER BY nombre`);
    return filas.map((f) => ({ id: Number(f.id), nombre: String(f.nombre) }));
  }
}
