import type { EntityManager } from 'typeorm';
import type { DatosProveedor } from '../../dominio/proveedores/Proveedor';
import type { RepositorioProveedores } from '../../dominio/proveedores/repositorios';
import { traducirErrorBD } from '../erroresBD';

type Fila = Record<string, unknown>;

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
}
