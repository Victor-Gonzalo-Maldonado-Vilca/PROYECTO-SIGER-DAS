import type { DataSource, EntityManager } from 'typeorm';
import type {
  ConsultaPagosSueldo,
  ConsultaSueldos,
  RepositorioPagosSueldo,
  RepositorioSueldos,
} from '../../dominio/personal/repositorios';
import type {
  DatosActualizacionSueldo,
  DatosRegistroPago,
  DatosRegistroSueldo,
  EmpleadoConSueldo,
  FilaPago,
  FiltroPagos,
  FilaSueldo,
  OpcionEmpleado,
  SueldoRegistrado,
} from '../../dominio/personal/Sueldo';
import { traducirErrorBD } from '../erroresBD';

type Fila = Record<string, unknown>;

// DATE de PostgreSQL llega como texto AAAA-MM-DD gracias al cast en el SELECT.
const aFilaSueldo = (f: Fila): FilaSueldo => ({
  id: Number(f.id),
  empleadoId: Number(f.empleado_id),
  codigoEmpleado: String(f.codigo),
  empleado: String(f.nombre_completo),
  monto: Number(f.monto),
  fechaVigencia: String(f.fecha_vigencia),
});

export class RepositorioSueldosTypeORM implements RepositorioSueldos {
  constructor(private readonly em: EntityManager) {}

  async tieneSueldoVigente(empleadoId: number): Promise<boolean> {
    const filas: Fila[] = await this.em.query(
      `SELECT 1 FROM tab_sueldo_empleado WHERE empleado_id = $1 AND vigente LIMIT 1`,
      [empleadoId],
    );
    return filas.length > 0;
  }

  async registrar(d: DatosRegistroSueldo): Promise<number> {
    try {
      const [f]: Fila[] = await this.em.query(
        `INSERT INTO tab_sueldo_empleado (empleado_id, monto, fecha_vigencia, vigente)
         VALUES ($1, $2, $3, TRUE)
         RETURNING id`,
        [d.empleadoId, d.monto, d.fechaVigencia],
      );
      return Number(f.id);
    } catch (error) {
      throw traducirErrorBD(error); // el índice parcial uq_sueldo_vigente_por_empleado -> MSG-124
    }
  }

  async vigente(empleadoId: number): Promise<number | null> {
    const [f]: Fila[] = await this.em.query(
      `SELECT id FROM tab_sueldo_empleado WHERE empleado_id = $1 AND vigente FOR SHARE`,
      [empleadoId],
    );
    return f ? Number(f.id) : null;
  }

  async bloquear(sueldoId: number): Promise<SueldoRegistrado | null> {
    const [f]: Fila[] = await this.em.query(
      `SELECT id, empleado_id, monto, fecha_vigencia::text AS fecha_vigencia
         FROM tab_sueldo_empleado WHERE id = $1 FOR UPDATE`,
      [sueldoId],
    );
    if (!f) return null;
    return {
      id: Number(f.id),
      empleadoId: Number(f.empleado_id),
      monto: Number(f.monto),
      fechaVigencia: String(f.fecha_vigencia),
    };
  }

  async actualizar(sueldoId: number, d: DatosActualizacionSueldo): Promise<void> {
    await this.em.query(`UPDATE tab_sueldo_empleado SET monto = $2, fecha_vigencia = $3 WHERE id = $1`, [
      sueldoId,
      d.monto,
      d.fechaVigencia,
    ]);
  }

  async eliminar(sueldoId: number): Promise<void> {
    await this.em.query(`DELETE FROM tab_sueldo_empleado WHERE id = $1`, [sueldoId]);
  }
}

export class RepositorioPagosSueldoTypeORM implements RepositorioPagosSueldo {
  constructor(private readonly em: EntityManager) {}

  async registrar(d: DatosRegistroPago, sueldoEmpleadoId: number, usuarioId: number): Promise<number> {
    const [f]: Fila[] = await this.em.query(
      `INSERT INTO tab_pago_sueldo (empleado_id, sueldo_empleado_id, monto, fecha_pago, usuario_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [d.empleadoId, sueldoEmpleadoId, d.monto, d.fechaPago, usuarioId],
    );
    return Number(f.id);
  }
}

export class ConsultaPagosSueldoTypeORM implements ConsultaPagosSueldo {
  constructor(private readonly ds: DataSource) {}

  // ILA-0045 paso 7: cada filtro ausente (NULL) deja pasar todas las filas.
  async listar(filtro: FiltroPagos = {}): Promise<FilaPago[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT p.id, p.empleado_id, e.codigo, e.nombre_completo, p.monto, p.fecha_pago::text AS fecha_pago
         FROM tab_pago_sueldo p
         JOIN tab_empleado e ON e.id = p.empleado_id
        WHERE ($1::int IS NULL OR p.empleado_id = $1)
          AND ($2::date IS NULL OR p.fecha_pago >= $2)
          AND ($3::date IS NULL OR p.fecha_pago <= $3)
     ORDER BY p.fecha_pago DESC, p.id DESC`,
      [filtro.empleadoId ?? null, filtro.desde ?? null, filtro.hasta ?? null],
    );
    return filas.map((f) => ({
      id: Number(f.id),
      empleadoId: Number(f.empleado_id),
      codigoEmpleado: String(f.codigo),
      empleado: String(f.nombre_completo),
      monto: Number(f.monto),
      fechaPago: String(f.fecha_pago),
    }));
  }

  async empleadosConSueldo(): Promise<EmpleadoConSueldo[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT e.id, e.codigo, e.nombre_completo, s.monto
         FROM tab_empleado e
         JOIN tab_sueldo_empleado s ON s.empleado_id = e.id AND s.vigente
     ORDER BY e.nombre_completo`,
    );
    return filas.map((f) => ({
      id: Number(f.id),
      codigo: String(f.codigo),
      nombreCompleto: String(f.nombre_completo),
      sueldo: Number(f.monto),
    }));
  }
}

export class ConsultaSueldosTypeORM implements ConsultaSueldos {
  constructor(private readonly ds: DataSource) {}

  async listar(): Promise<FilaSueldo[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT s.id, s.empleado_id, e.codigo, e.nombre_completo, s.monto, s.fecha_vigencia::text AS fecha_vigencia
         FROM tab_sueldo_empleado s
         JOIN tab_empleado e ON e.id = s.empleado_id
        WHERE s.vigente
     ORDER BY e.id`,
    );
    return filas.map(aFilaSueldo);
  }

  async empleados(): Promise<OpcionEmpleado[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT e.id, e.codigo, e.nombre_completo,
              EXISTS (SELECT 1 FROM tab_sueldo_empleado s WHERE s.empleado_id = e.id AND s.vigente) AS tiene
         FROM tab_empleado e
     ORDER BY e.nombre_completo`,
    );
    return filas.map((f) => ({
      id: Number(f.id),
      codigo: String(f.codigo),
      nombreCompleto: String(f.nombre_completo),
      tieneSueldoVigente: f.tiene === true,
    }));
  }
}
