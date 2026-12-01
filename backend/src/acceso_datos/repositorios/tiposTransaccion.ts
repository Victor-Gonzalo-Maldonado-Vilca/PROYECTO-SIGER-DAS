import type { DataSource, EntityManager } from 'typeorm';
import { ErrorConflicto } from '../../dominio/compartido/errores';
import type {
  ConsultaTiposTransaccion,
  FiltroTiposTransaccion,
  RepositorioTiposTransaccion,
} from '../../dominio/finanzas/repositorios';
import {
  errorNombreDeOtroTipo,
  type DatosTipoTransaccion,
  type EstadoTipoTransaccion,
  type TipoTransaccionNegocio,
} from '../../dominio/finanzas/TipoTransaccionNegocio';
import { traducirErrorBD } from '../erroresBD';

type Fila = Record<string, unknown>;

const SELECCION = `SELECT id, codigo, nombre, descripcion, estado, fecha_creacion, version FROM tab_tipo_transaccion`;

const aTipo = (f: Fila): TipoTransaccionNegocio => ({
  id: Number(f.id),
  codigo: String(f.codigo),
  nombre: String(f.nombre),
  descripcion: (f.descripcion as string | null) ?? null,
  estado: f.estado as EstadoTipoTransaccion,
  fechaCreacion: f.fecha_creacion as Date,
  version: Number(f.version),
});

export class RepositorioTiposTransaccionTypeORM implements RepositorioTiposTransaccion {
  constructor(private readonly em: EntityManager) {}

  async existeNombre(nombre: string, excluirId?: number): Promise<boolean> {
    const filas: Fila[] = await this.em.query(
      `SELECT 1 FROM tab_tipo_transaccion WHERE LOWER(nombre) = LOWER($1) AND id IS DISTINCT FROM $2`,
      [nombre, excluirId ?? null],
    );
    return filas.length > 0;
  }

  async registrar(d: DatosTipoTransaccion): Promise<{ id: number; codigo: string }> {
    try {
      const [f]: Fila[] = await this.em.query(
        `INSERT INTO tab_tipo_transaccion (nombre, descripcion, estado) VALUES ($1, $2, $3) RETURNING id, codigo`,
        [d.nombre, d.descripcion, d.estado],
      );
      return { id: Number(f.id), codigo: String(f.codigo) };
    } catch (error) {
      throw traducirErrorBD(error);
    }
  }

  async bloquear(tipoId: number): Promise<TipoTransaccionNegocio | null> {
    const [f]: Fila[] = await this.em.query(`${SELECCION} WHERE id = $1 FOR UPDATE`, [tipoId]);
    return f ? aTipo(f) : null;
  }

  async actualizar(tipoId: number, d: DatosTipoTransaccion): Promise<number> {
    try {
      // Con UPDATE ... RETURNING, el driver de PostgreSQL devuelve [filas, cantidad].
      const [[f]]: [Fila[], number] = await this.em.query(
        `UPDATE tab_tipo_transaccion SET nombre = $2, descripcion = $3, estado = $4, version = version + 1
          WHERE id = $1
      RETURNING version`,
        [tipoId, d.nombre, d.descripcion, d.estado],
      );
      return Number(f.version);
    } catch (error) {
      const traducido = traducirErrorBD(error);
      // El índice único no distingue el alta de la edición: aquí corresponde MSG-41.
      throw traducido instanceof ErrorConflicto ? errorNombreDeOtroTipo() : traducido;
    }
  }

  // Ninguna tabla referencia a los tipos todavía: ampliar al crear la primera relación.
  async tieneOperacionesActivas(_tipoId: number): Promise<boolean> {
    return false;
  }

  async eliminar(tipoId: number): Promise<void> {
    await this.em.query(`DELETE FROM tab_tipo_transaccion WHERE id = $1`, [tipoId]);
  }
}

export class ConsultaTiposTransaccionTypeORM implements ConsultaTiposTransaccion {
  constructor(private readonly ds: DataSource) {}

  // strpos evita que % o _ del criterio actúen como comodines; id ASC = código ascendente.
  async listar({ nombre, estado }: FiltroTiposTransaccion): Promise<TipoTransaccionNegocio[]> {
    const filas: Fila[] = await this.ds.query(
      `${SELECCION}
        WHERE ($1::text IS NULL OR STRPOS(LOWER(nombre), LOWER($1)) > 0)
          AND ($2::text IS NULL OR estado = $2)
     ORDER BY id`,
      [nombre ?? null, estado ?? null],
    );
    return filas.map(aTipo);
  }

  async detalle(tipoId: number): Promise<TipoTransaccionNegocio | null> {
    const [f]: Fila[] = await this.ds.query(`${SELECCION} WHERE id = $1`, [tipoId]);
    return f ? aTipo(f) : null;
  }
}
