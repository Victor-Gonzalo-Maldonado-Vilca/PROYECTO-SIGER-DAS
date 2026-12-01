import type { DataSource, EntityManager } from 'typeorm';
import { AREA_TALLER, type AreaNegocio, type DatosIngreso, type Ingreso } from '../../dominio/finanzas/Ingreso';
import type {
  ConsultaIngresos,
  FilaIngreso,
  FiltroPorMecanico,
  IngresoMecanico,
  FiltroTotales,
  Mecanico,
  RepositorioIngresos,
  TotalArea,
} from '../../dominio/finanzas/repositorios';

type Fila = Record<string, unknown>;

const aArea = (f: Fila): AreaNegocio => ({
  id: Number(f.id),
  nombre: String(f.nombre),
  habilitada: Boolean(f.habilitada),
});

// Compartida por TBL-30 (ILA-0058) y TBL-38 (ILA-0060), dentro o fuera de una transacción.
export async function ingresosPorMecanico(
  bd: Pick<EntityManager, 'query'>,
  { desde, hasta, empleadoId }: FiltroPorMecanico,
): Promise<IngresoMecanico[]> {
  const filas: Fila[] = await bd.query(
    `SELECT e.id, e.nombre_completo, COUNT(*) AS servicios, SUM(i.monto) AS total
       FROM tab_ingreso i
       JOIN tab_empleado e ON e.id = i.empleado_id
       JOIN tab_area_negocio a ON a.id = i.area_id AND a.nombre = $4
      WHERE i.fecha BETWEEN $1 AND $2 AND ($3::int IS NULL OR e.id = $3)
   GROUP BY e.id, e.nombre_completo
   ORDER BY total DESC, e.nombre_completo`,
    [desde, hasta, empleadoId ?? null, AREA_TALLER],
  );
  return filas.map((f) => ({
    empleadoId: Number(f.id),
    mecanico: String(f.nombre_completo),
    servicios: Number(f.servicios),
    total: Number(f.total),
  }));
}

export class RepositorioIngresosTypeORM implements RepositorioIngresos {
  constructor(private readonly em: EntityManager) {}

  async area(areaId: number): Promise<AreaNegocio | null> {
    const [f]: Fila[] = await this.em.query(`SELECT id, nombre, habilitada FROM tab_area_negocio WHERE id = $1`, [areaId]);
    return f ? aArea(f) : null;
  }

  async esMecanico(empleadoId: number): Promise<boolean> {
    const filas: Fila[] = await this.em.query(
      `SELECT 1 FROM tab_empleado WHERE id = $1 AND rol = 'MECANICO' FOR SHARE`,
      [empleadoId],
    );
    return filas.length > 0;
  }

  async hayMecanicos(): Promise<boolean> {
    const filas: Fila[] = await this.em.query(`SELECT 1 FROM tab_empleado WHERE rol = 'MECANICO' LIMIT 1`);
    return filas.length > 0;
  }

  async registrar(d: DatosIngreso): Promise<{ id: number; codigo: string }> {
    const [f]: Fila[] = await this.em.query(
      `INSERT INTO tab_ingreso (area_id, monto, concepto, fecha, usuario_id, empleado_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, codigo`,
      [d.areaId, d.monto, d.concepto, d.fecha, d.usuarioId, d.empleadoId],
    );
    return { id: Number(f.id), codigo: String(f.codigo) };
  }

  async bloquear(ingresoId: number): Promise<Ingreso | null> {
    const [f]: Fila[] = await this.em.query(
      `SELECT id, codigo, area_id, monto, concepto, TO_CHAR(fecha, 'YYYY-MM-DD') AS fecha, usuario_id, empleado_id
         FROM tab_ingreso WHERE id = $1 FOR UPDATE`,
      [ingresoId],
    );
    if (!f) return null;
    return {
      id: Number(f.id),
      codigo: String(f.codigo),
      areaId: Number(f.area_id),
      monto: Number(f.monto),
      concepto: String(f.concepto),
      fecha: String(f.fecha),
      usuarioId: Number(f.usuario_id),
      empleadoId: f.empleado_id == null ? null : Number(f.empleado_id),
    };
  }

  async eliminar(ingresoId: number): Promise<void> {
    await this.em.query(`DELETE FROM tab_ingreso WHERE id = $1`, [ingresoId]);
  }
}

export class ConsultaIngresosTypeORM implements ConsultaIngresos {
  constructor(private readonly ds: DataSource) {}

  // strpos evita que % o _ del criterio actúen como comodines; lo último registrado va primero.
  async listar(texto?: string): Promise<FilaIngreso[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT i.id, i.codigo, TO_CHAR(i.fecha, 'YYYY-MM-DD') AS fecha, a.nombre AS area, i.monto, i.concepto
         FROM tab_ingreso i JOIN tab_area_negocio a ON a.id = i.area_id
        WHERE $1::text IS NULL
           OR STRPOS(LOWER(i.codigo), LOWER($1)) > 0
           OR STRPOS(LOWER(a.nombre), LOWER($1)) > 0
           OR STRPOS(TO_CHAR(i.fecha, 'DD/MM/YYYY'), $1) > 0
     ORDER BY i.id DESC`,
      [texto ?? null],
    );
    return filas.map((f) => ({
      id: Number(f.id),
      codigo: String(f.codigo),
      fecha: String(f.fecha),
      area: String(f.area),
      monto: Number(f.monto),
      concepto: String(f.concepto),
    }));
  }

  async areas(): Promise<AreaNegocio[]> {
    const filas: Fila[] = await this.ds.query(`SELECT id, nombre, habilitada FROM tab_area_negocio ORDER BY id`);
    return filas.map(aArea);
  }

  async mecanicos(): Promise<Mecanico[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT id, nombre_completo FROM tab_empleado WHERE rol = 'MECANICO' ORDER BY nombre_completo`,
    );
    return filas.map((f) => ({ id: Number(f.id), nombre: String(f.nombre_completo) }));
  }

  async porMecanico(filtro: FiltroPorMecanico): Promise<IngresoMecanico[]> {
    return ingresosPorMecanico(this.ds, filtro);
  }

  async totales({ desde, hasta, areaId }: FiltroTotales): Promise<TotalArea[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT a.id, a.nombre, SUM(i.monto) AS total
         FROM tab_ingreso i JOIN tab_area_negocio a ON a.id = i.area_id
        WHERE i.fecha BETWEEN $1 AND $2 AND ($3::int IS NULL OR a.id = $3)
     GROUP BY a.id, a.nombre
     ORDER BY a.id`,
      [desde, hasta, areaId ?? null],
    );
    return filas.map((f) => ({ areaId: Number(f.id), area: String(f.nombre), total: Number(f.total) }));
  }
}
