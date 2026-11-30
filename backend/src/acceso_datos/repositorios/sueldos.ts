import type { DataSource, EntityManager } from 'typeorm';
import type { ConsultaSueldos, RepositorioSueldos } from '../../dominio/personal/repositorios';
import type { DatosRegistroSueldo, FilaSueldo, OpcionEmpleado } from '../../dominio/personal/Sueldo';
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
