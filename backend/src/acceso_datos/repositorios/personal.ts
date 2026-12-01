import type { DataSource, EntityManager } from 'typeorm';
import type {
  DatosActualizacionEmpleado,
  DatosEmpleado,
  DetalleEmpleado,
  FilaEmpleado,
} from '../../dominio/personal/Empleado';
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

const aDetalle = (f: Fila): DetalleEmpleado => ({
  ...aFila(f),
  direccion: String(f.direccion),
  telefono: String(f.telefono),
  sueldo: f.sueldo == null ? null : Number(f.sueldo),
  version: Number(f.version),
});

// Empleado con su sueldo vigente (puede no tener uno).
const SELECT_DETALLE = `
  SELECT e.id, e.codigo, e.nombre_completo, e.dni, e.direccion, e.telefono, e.cargo, e.rol, e.version,
         s.monto AS sueldo
    FROM tab_empleado e
LEFT JOIN tab_sueldo_empleado s ON s.empleado_id = e.id AND s.vigente
   WHERE e.id = $1`;

// Fecha de Perú: la BD trabaja en UTC y después de las 19:00 ya sería el día siguiente.
const HOY_PERU = `(NOW() AT TIME ZONE 'America/Lima')::DATE`;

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
    const [f]: Fila[] = await this.em.query(
      `INSERT INTO tab_sueldo_empleado (empleado_id, monto, fecha_vigencia, vigente)
       VALUES ($1, $2, ${HOY_PERU}, TRUE)
       RETURNING id`,
      [empleadoId, monto],
    );
    return Number(f.id);
  }

  async bloquear(empleadoId: number): Promise<DetalleEmpleado | null> {
    // FOR UPDATE OF e: el lado opcional del LEFT JOIN no se puede bloquear.
    const [f]: Fila[] = await this.em.query(`${SELECT_DETALLE} FOR UPDATE OF e`, [empleadoId]);
    return f ? aDetalle(f) : null;
  }

  async actualizar(empleadoId: number, d: Omit<DatosActualizacionEmpleado, 'sueldo'>): Promise<number> {
    // Con UPDATE ... RETURNING, el driver de PostgreSQL devuelve [filas, cantidad].
    const [[f]]: [Fila[], number] = await this.em.query(
      `UPDATE tab_empleado
          SET direccion = $2, telefono = $3, cargo = $4, version = version + 1
        WHERE id = $1
    RETURNING version`,
      [empleadoId, d.direccion, d.telefono, d.cargo],
    );
    return Number(f.version);
  }

  async actualizarSueldoVigente(empleadoId: number, monto: number): Promise<void> {
    const [filas]: [Fila[], number] = await this.em.query(
      `UPDATE tab_sueldo_empleado SET monto = $2 WHERE empleado_id = $1 AND vigente RETURNING id`,
      [empleadoId, monto],
    );
    if (filas.length === 0) await this.registrarSueldoVigente(empleadoId, monto);
  }

  async referencias(empleadoId: number): Promise<string[]> {
    const referencias: string[] = [];
    // ILA-0048: los pagos de nómina apuntan directo al empleado.
    const [p]: Fila[] = await this.em.query(`SELECT COUNT(*) AS pagos FROM tab_pago_sueldo WHERE empleado_id = $1`, [
      empleadoId,
    ]);
    if (Number(p.pagos) > 0) referencias.push(`${Number(p.pagos)} pago(s) de sueldo`);

    // ILA-0056: los ingresos de taller apuntan al mecánico.
    const [i]: Fila[] = await this.em.query(`SELECT COUNT(*) AS ingresos FROM tab_ingreso WHERE empleado_id = $1`, [
      empleadoId,
    ]);
    if (Number(i.ingresos) > 0) referencias.push(`${Number(i.ingresos)} ingreso(s) de taller`);

    // Las operaciones guardan el usuario que las hizo: se revisa la cuenta vinculada al empleado.
    const [f]: Fila[] = await this.em.query(
      `SELECT u.estado AS cuenta,
              (SELECT COUNT(*) FROM tab_trazabilidad t WHERE t.usuario_id = u.id)        AS ordenes,
              (SELECT COUNT(*) FROM tab_cs c WHERE c.usuario_id = u.id)                  AS conformidades,
              (SELECT COUNT(*) FROM tab_comprobante_oficial c WHERE c.usuario_id = u.id) AS comprobantes,
              (SELECT COUNT(*) FROM tab_venta_moto v WHERE v.usuario_id = u.id)          AS ventas,
              (SELECT COUNT(*) FROM tab_p p WHERE p.usuario_id = u.id)                   AS proformas,
              (SELECT COUNT(*) FROM tab_dor d WHERE d.usuario_id = u.id)                 AS repuestos,
              (SELECT COUNT(*) FROM tab_movimiento_producto m WHERE m.usuario_id = u.id) AS movimientos
         FROM tab_empleado e
         JOIN tab_usuario u ON u.id = e.usuario_id
        WHERE e.id = $1`,
      [empleadoId],
    );
    if (!f) return referencias; // sin cuenta vinculada no puede haber operado en el sistema
    const n = (v: unknown) => Number(v);
    if (f.cuenta === 'ACTIVA') referencias.push('cuenta de usuario activa');
    if (n(f.ordenes) > 0) referencias.push(`${n(f.ordenes)} movimiento(s) de órdenes de servicio`);
    if (n(f.conformidades) > 0) referencias.push(`${n(f.conformidades)} conformidad(es) de servicio`);
    if (n(f.comprobantes) > 0) referencias.push(`${n(f.comprobantes)} comprobante(s) emitido(s)`);
    if (n(f.ventas) > 0) referencias.push(`${n(f.ventas)} venta(s) de moto`);
    if (n(f.proformas) > 0) referencias.push(`${n(f.proformas)} proforma(s)`);
    if (n(f.repuestos) > 0) referencias.push(`${n(f.repuestos)} repuesto(s) imputado(s)`);
    if (n(f.movimientos) > 0) referencias.push(`${n(f.movimientos)} movimiento(s) de inventario`);
    return referencias;
  }

  async eliminar(empleadoId: number): Promise<void> {
    // El historial de sueldos base pertenece al empleado y se va con él (sin filas huérfanas).
    await this.em.query(`DELETE FROM tab_sueldo_empleado WHERE empleado_id = $1`, [empleadoId]);
    await this.em.query(`DELETE FROM tab_empleado WHERE id = $1`, [empleadoId]);
  }
}

export class ConsultaPersonalTypeORM implements ConsultaPersonal {
  constructor(private readonly ds: DataSource) {}

  // ILA-0028 pasos 3 y 5: TBL-25 por código ascendente; el código sale del id.
  async listar(criterio?: string): Promise<FilaEmpleado[]> {
    // % y _ del usuario se buscan como texto, no como comodines.
    const patron = criterio ? `%${criterio.replace(/[\\%_]/g, (c) => `\\${c}`)}%` : null;
    const filas: Fila[] = await this.ds.query(
      `SELECT id, codigo, nombre_completo, dni, cargo, rol
         FROM tab_empleado
        WHERE $1::text IS NULL
           OR nombre_completo ILIKE $1
           OR dni LIKE $1
           OR cargo ILIKE $1
     ORDER BY id
        LIMIT 500`,
      [patron],
    );
    return filas.map(aFila);
  }

  async detalle(empleadoId: number): Promise<DetalleEmpleado | null> {
    const [f]: Fila[] = await this.ds.query(SELECT_DETALLE, [empleadoId]);
    return f ? aDetalle(f) : null;
  }
}
