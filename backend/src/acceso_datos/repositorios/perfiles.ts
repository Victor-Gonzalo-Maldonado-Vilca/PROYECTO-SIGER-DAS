import type { DataSource, EntityManager } from 'typeorm';
import { esSoloGerente, type FilaPerfil, type ModuloCatalogo, type PerfilBloqueado } from '../../dominio/seguridad/Perfil';
import type { CodigoModulo, Rol } from '../../dominio/seguridad/permisos';
import type { ConsultaPerfiles, NuevoPerfil, RepositorioPerfiles } from '../../dominio/seguridad/repositorios';
import { traducirErrorBD } from '../erroresBD';

type Fila = Record<string, unknown>;
type Consultor = Pick<EntityManager, 'query'>;

async function leerCatalogo(db: Consultor): Promise<ModuloCatalogo[]> {
  const filas: Fila[] = await db.query(`SELECT codigo, nombre, es_financiero FROM tab_modulo ORDER BY codigo`);
  return filas.map((f) => ({
    codigo: f.codigo as CodigoModulo,
    nombre: String(f.nombre),
    esFinanciero: Boolean(f.es_financiero),
    soloGerente: esSoloGerente(String(f.codigo), Boolean(f.es_financiero)),
  }));
}

export class RepositorioPerfilesTypeORM implements RepositorioPerfiles {
  constructor(private readonly em: EntityManager) {}

  catalogoModulos(): Promise<ModuloCatalogo[]> {
    return leerCatalogo(this.em);
  }

  async existeNombre(nombre: string, exceptoPerfilId?: number): Promise<boolean> {
    const filas: Fila[] = await this.em.query(
      `SELECT 1 FROM tab_perfil_permiso WHERE LOWER(nombre_perfil) = LOWER($1) AND ($2::int IS NULL OR id <> $2)`,
      [nombre, exceptoPerfilId ?? null],
    );
    return filas.length > 0;
  }

  async registrar(p: NuevoPerfil): Promise<{ id: number; codigo: string }> {
    try {
      // El código PRF-NN se arma con el id que asigna la secuencia, en la misma sentencia.
      const [f]: Fila[] = await this.em.query(
        `WITH s AS (SELECT nextval(pg_get_serial_sequence('tab_perfil_permiso', 'id'))::int AS id)
         INSERT INTO tab_perfil_permiso (id, codigo, nombre_perfil, rol_asociado, descripcion)
         SELECT id, 'PRF-' || LPAD(id::text, 2, '0'), $1, $2, $3 FROM s
         RETURNING id, codigo`,
        [p.nombre, p.rol, p.descripcion],
      );
      await this.em.query(`INSERT INTO tab_perfil_modulo (perfil_id, modulo_codigo) SELECT $1, UNNEST($2::varchar[])`, [
        f.id,
        p.modulos,
      ]);
      return { id: Number(f.id), codigo: String(f.codigo) };
    } catch (error) {
      throw traducirErrorBD(error); // uq_perfil_nombre -> MSG-96
    }
  }

  async bloquearPerfilesConSeguridad(): Promise<number[]> {
    const filas: Fila[] = await this.em.query(
      `SELECT p.id
         FROM tab_perfil_permiso p
        WHERE EXISTS (SELECT 1 FROM tab_perfil_modulo pm WHERE pm.perfil_id = p.id AND pm.modulo_codigo = 'MOD-01')
     ORDER BY p.id
          FOR UPDATE OF p`,
    );
    return filas.map((f) => Number(f.id));
  }

  async bloquearPerfil(perfilId: number): Promise<PerfilBloqueado | null> {
    const [f]: Fila[] = await this.em.query(
      `SELECT p.id, p.codigo, p.nombre_perfil, p.rol_asociado, p.descripcion, p.version,
              COALESCE(ARRAY(SELECT pm.modulo_codigo FROM tab_perfil_modulo pm
                              WHERE pm.perfil_id = p.id ORDER BY pm.modulo_codigo), '{}') AS modulos
         FROM tab_perfil_permiso p
        WHERE p.id = $1
          FOR UPDATE OF p`,
      [perfilId],
    );
    if (!f) return null;
    return {
      id: Number(f.id),
      codigo: String(f.codigo),
      nombre: String(f.nombre_perfil),
      rol: f.rol_asociado as Rol,
      descripcion: f.descripcion == null ? null : String(f.descripcion),
      modulos: f.modulos as CodigoModulo[],
      version: Number(f.version),
    };
  }

  async contarCuentasActivas(perfilIds: number[]): Promise<number> {
    const [f]: Fila[] = await this.em.query(
      `SELECT COUNT(*) AS total FROM tab_usuario WHERE estado = 'ACTIVA' AND perfil_id = ANY($1::int[])`,
      [perfilIds],
    );
    return Number(f.total);
  }

  async actualizar(perfilId: number, nombre: string, descripcion: string | null, modulos: CodigoModulo[]): Promise<number> {
    try {
      // Con UPDATE ... RETURNING, el driver de PostgreSQL devuelve [filas, cantidad].
      const [[f]]: [Fila[], number] = await this.em.query(
        `UPDATE tab_perfil_permiso
            SET nombre_perfil = $2, descripcion = $3, version = version + 1
          WHERE id = $1
      RETURNING version`,
        [perfilId, nombre, descripcion],
      );
      await this.em.query(`DELETE FROM tab_perfil_modulo WHERE perfil_id = $1`, [perfilId]);
      await this.em.query(`INSERT INTO tab_perfil_modulo (perfil_id, modulo_codigo) SELECT $1, UNNEST($2::varchar[])`, [
        perfilId,
        modulos,
      ]);
      return Number(f.version);
    } catch (error) {
      throw traducirErrorBD(error); // uq_perfil_nombre -> MSG-96
    }
  }

  async contarCuentasDelPerfil(perfilId: number): Promise<{ activas: number; inactivas: number }> {
    const [f]: Fila[] = await this.em.query(
      `SELECT COUNT(*) FILTER (WHERE estado = 'ACTIVA') AS activas, COUNT(*) FILTER (WHERE estado <> 'ACTIVA') AS inactivas
         FROM tab_usuario WHERE perfil_id = $1`,
      [perfilId],
    );
    return { activas: Number(f.activas), inactivas: Number(f.inactivas) };
  }

  async eliminar(perfilId: number): Promise<void> {
    try {
      await this.em.query(`DELETE FROM tab_perfil_permiso WHERE id = $1`, [perfilId]);
    } catch (error) {
      throw traducirErrorBD(error); // tab_usuario_perfil_id_fkey -> MSG-101
    }
  }
}

export class ConsultaPerfilesTypeORM implements ConsultaPerfiles {
  constructor(private readonly ds: DataSource) {}

  async listar(criterio?: string): Promise<FilaPerfil[]> {
    // % y _ escritos se buscan como texto; el rol se compara por su código y por su nombre visible.
    const patron = criterio ? `%${criterio.replace(/[\\%_]/g, (c) => `\\${c}`)}%` : null;
    const filas: Fila[] = await this.ds.query(
      `SELECT p.id, p.codigo, p.nombre_perfil, p.rol_asociado, p.descripcion, p.version,
              COALESCE(ARRAY_AGG(pm.modulo_codigo ORDER BY pm.modulo_codigo)
                       FILTER (WHERE pm.modulo_codigo IS NOT NULL), '{}') AS modulos
         FROM tab_perfil_permiso p
    LEFT JOIN tab_perfil_modulo pm ON pm.perfil_id = p.id
        WHERE $1::text IS NULL
           OR p.nombre_perfil ILIKE $1
           OR p.rol_asociado ILIKE $1
           OR CASE p.rol_asociado WHEN 'GERENTE' THEN 'Gerente' WHEN 'VENDEDOR' THEN 'Vendedor' ELSE 'Mecánico' END ILIKE $1
     GROUP BY p.id
     ORDER BY p.codigo`,
      [patron],
    );
    return filas.map((f) => ({
      id: Number(f.id),
      codigo: String(f.codigo),
      nombre: String(f.nombre_perfil),
      rol: f.rol_asociado as Rol,
      descripcion: f.descripcion == null ? null : String(f.descripcion),
      modulos: f.modulos as CodigoModulo[],
      version: Number(f.version),
    }));
  }

  modulos(): Promise<ModuloCatalogo[]> {
    return leerCatalogo(this.ds);
  }
}
