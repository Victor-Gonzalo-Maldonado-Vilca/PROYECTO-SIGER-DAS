import type { DataSource, EntityManager } from 'typeorm';
import type { DatosEmpleado, FilaEmpleado } from '../../dominio/personal/Empleado';
import type { ConsultaPersonal, RepositorioPersonal } from '../../dominio/personal/repositorios';
import type { Rol } from '../../dominio/seguridad/permisos';
import { traducirErrorBD } from '../erroresBD';

type Fila = Record<string, unknown>;

const aFila = (f: Fila): FilaEmpleado => ({
  id: Number(f.id),
  codigo: String(f.codigo),
  nombreCompleto: String(f.nombre_completo),
  dni: String(f.dni),
  cargo: String(f.cargo),
  rol: f.rol as Rol,
});

export class RepositorioPersonalTypeORM implements RepositorioPersonal {
  constructor(private readonly em: EntityManager) {}

  async existeDni(dni: string): Promise<boolean> {
    const filas: Fila[] = await this.em.query(`SELECT 1 FROM tab_empleado WHERE dni = $1 LIMIT 1`, [dni]);
    return filas.length > 0;
  }

  async registrar(d: DatosEmpleado): Promise<{ id: number; codigo: string }> {
    try {
      const [f]: Fila[] = await this.em.query(
        `INSERT INTO tab_empleado (nombre_completo, dni, direccion, telefono, cargo, rol)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, codigo`,
        [d.nombreCompleto, d.dni, d.direccion, d.telefono, d.cargo, d.rol],
      );
      return { id: Number(f.id), codigo: String(f.codigo) };
    } catch (error) {
      throw traducirErrorBD(error); // dos registros simultáneos del mismo DNI -> MSG-88
    }
  }

  async registrarSueldoVigente(empleadoId: number, monto: number): Promise<number> {
    // Fecha de Perú: la BD trabaja en UTC y después de las 19:00 ya sería el día siguiente.
    const [f]: Fila[] = await this.em.query(
      `INSERT INTO tab_sueldo_empleado (empleado_id, monto, fecha_vigencia, vigente)
       VALUES ($1, $2, (NOW() AT TIME ZONE 'America/Lima')::DATE, TRUE)
       RETURNING id`,
      [empleadoId, monto],
    );
    return Number(f.id);
  }
}

export class ConsultaPersonalTypeORM implements ConsultaPersonal {
  constructor(private readonly ds: DataSource) {}

  // ILA-0028 paso 3: TBL-25 ordenada por código ascendente.
  async listar(): Promise<FilaEmpleado[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT id, codigo, nombre_completo, dni, cargo, rol FROM tab_empleado ORDER BY id LIMIT 500`,
    );
    return filas.map(aFila);
  }
}
