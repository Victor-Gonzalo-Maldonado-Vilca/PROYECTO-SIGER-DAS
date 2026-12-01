import type { DataSource, EntityManager } from 'typeorm';
import type { DatosGasto, GastoOperativo } from '../../dominio/finanzas/GastoOperativo';
import type {
  CategoriaGasto,
  ConsultaGastos,
  FilaGasto,
  FiltroGastos,
  RepositorioGastos,
} from '../../dominio/finanzas/repositorios';

type Fila = Record<string, unknown>;

const SELECCION = `SELECT g.id, g.concepto, g.monto, TO_CHAR(g.fecha, 'YYYY-MM-DD') AS fecha, g.categoria_id,
                          c.nombre AS categoria, g.area_id, g.version
                     FROM tab_gasto_operativo g JOIN tab_categoria_gasto c ON c.id = g.categoria_id`;

const aGasto = (f: Fila): FilaGasto => ({
  id: Number(f.id),
  concepto: String(f.concepto),
  monto: Number(f.monto),
  fecha: String(f.fecha),
  categoriaId: Number(f.categoria_id),
  categoria: String(f.categoria),
  areaId: f.area_id == null ? null : Number(f.area_id),
  version: Number(f.version),
});

export class RepositorioGastosTypeORM implements RepositorioGastos {
  constructor(private readonly em: EntityManager) {}

  async existeCategoria(categoriaId: number): Promise<boolean> {
    const filas: Fila[] = await this.em.query(`SELECT 1 FROM tab_categoria_gasto WHERE id = $1`, [categoriaId]);
    return filas.length > 0;
  }

  async registrar(d: DatosGasto, usuarioId: number): Promise<number> {
    const [f]: Fila[] = await this.em.query(
      `INSERT INTO tab_gasto_operativo (concepto, monto, fecha, categoria_id, usuario_id, area_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [d.concepto, d.monto, d.fecha, d.categoriaId, usuarioId, d.areaId],
    );
    return Number(f.id);
  }

  async bloquear(gastoId: number): Promise<GastoOperativo | null> {
    const [f]: Fila[] = await this.em.query(`${SELECCION} WHERE g.id = $1 FOR UPDATE OF g`, [gastoId]);
    return f ? aGasto(f) : null;
  }

  async actualizar(gastoId: number, d: DatosGasto): Promise<number> {
    // Con UPDATE ... RETURNING, el driver de PostgreSQL devuelve [filas, cantidad].
    const [[f]]: [Fila[], number] = await this.em.query(
      `UPDATE tab_gasto_operativo
          SET concepto = $2, monto = $3, fecha = $4, categoria_id = $5, area_id = $6, version = version + 1
        WHERE id = $1
    RETURNING version`,
      [gastoId, d.concepto, d.monto, d.fecha, d.categoriaId, d.areaId],
    );
    return Number(f.version);
  }

  async eliminar(gastoId: number): Promise<void> {
    await this.em.query(`DELETE FROM tab_gasto_operativo WHERE id = $1`, [gastoId]);
  }
}

export class ConsultaGastosTypeORM implements ConsultaGastos {
  constructor(private readonly ds: DataSource) {}

  async listar({ categoriaId, desde, hasta }: FiltroGastos): Promise<FilaGasto[]> {
    const filas: Fila[] = await this.ds.query(
      `${SELECCION}
        WHERE ($1::int IS NULL OR g.categoria_id = $1)
          AND ($2::date IS NULL OR g.fecha >= $2)
          AND ($3::date IS NULL OR g.fecha <= $3)
     ORDER BY g.fecha DESC, g.id DESC`,
      [categoriaId ?? null, desde ?? null, hasta ?? null],
    );
    return filas.map(aGasto);
  }

  async detalle(gastoId: number): Promise<FilaGasto | null> {
    const [f]: Fila[] = await this.ds.query(`${SELECCION} WHERE g.id = $1`, [gastoId]);
    return f ? aGasto(f) : null;
  }

  async categorias(): Promise<CategoriaGasto[]> {
    const filas: Fila[] = await this.ds.query(`SELECT id, nombre FROM tab_categoria_gasto ORDER BY id`);
    return filas.map((f) => ({ id: Number(f.id), nombre: String(f.nombre) }));
  }
}
