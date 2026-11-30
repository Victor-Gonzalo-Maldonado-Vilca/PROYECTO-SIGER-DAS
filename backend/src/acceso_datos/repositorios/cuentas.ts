import type { DataSource, EntityManager } from 'typeorm';
import type { CuentaBloqueada, EmpleadoSinCuenta, FilaCuenta, OpcionPerfil } from '../../dominio/seguridad/Cuenta';
import type { Rol } from '../../dominio/seguridad/permisos';
import type {
  ConsultaCuentas,
  EmpleadoParaCuenta,
  NuevaCuenta,
  RepositorioCuentas,
} from '../../dominio/seguridad/repositorios';
import { traducirErrorBD } from '../erroresBD';

type Fila = Record<string, unknown>;

const aPerfil = (f: Fila): OpcionPerfil => ({ id: Number(f.id), nombre: String(f.nombre_perfil), rol: f.rol_asociado as Rol });

export class RepositorioCuentasTypeORM implements RepositorioCuentas {
  constructor(private readonly em: EntityManager) {}

  async bloquearEmpleado(empleadoId: number): Promise<EmpleadoParaCuenta | null> {
    const [f]: Fila[] = await this.em.query(
      `SELECT id, nombre_completo, rol, usuario_id FROM tab_empleado WHERE id = $1 FOR UPDATE`,
      [empleadoId],
    );
    if (!f) return null;
    return {
      id: Number(f.id),
      nombreCompleto: String(f.nombre_completo),
      rol: f.rol as Rol,
      usuarioId: f.usuario_id == null ? null : Number(f.usuario_id),
    };
  }

  async perfil(perfilId: number): Promise<OpcionPerfil | null> {
    const [f]: Fila[] = await this.em.query(
      `SELECT id, nombre_perfil, rol_asociado FROM tab_perfil_permiso WHERE id = $1`,
      [perfilId],
    );
    return f ? aPerfil(f) : null;
  }

  async existeUsuario(usuario: string): Promise<boolean> {
    const filas: Fila[] = await this.em.query(`SELECT 1 FROM tab_usuario WHERE LOWER(usuario) = LOWER($1)`, [usuario]);
    return filas.length > 0;
  }

  async registrar(c: NuevaCuenta): Promise<number> {
    try {
      const [f]: Fila[] = await this.em.query(
        `INSERT INTO tab_usuario (usuario, contrasena_hash, nombre_completo, estado, perfil_id)
         VALUES ($1, $2, $3, 'ACTIVA', $4)
         RETURNING id`,
        [c.usuario, c.contrasenaHash, c.nombreCompleto, c.perfilId],
      );
      return Number(f.id);
    } catch (error) {
      throw traducirErrorBD(error); // tab_usuario_usuario_key -> MSG-154
    }
  }

  async vincularEmpleado(empleadoId: number, usuarioId: number): Promise<void> {
    try {
      await this.em.query(`UPDATE tab_empleado SET usuario_id = $2 WHERE id = $1`, [empleadoId, usuarioId]);
    } catch (error) {
      throw traducirErrorBD(error); // uq_empleado_usuario -> EMPLEADO-CON-CUENTA
    }
  }

  async bloquearCuenta(usuarioId: number): Promise<CuentaBloqueada | null> {
    // FOR UPDATE OF u: el lado opcional del LEFT JOIN no se puede bloquear.
    const [f]: Fila[] = await this.em.query(
      `SELECT u.id, u.usuario, u.perfil_id, u.estado, u.version, p.rol_asociado, e.rol AS rol_empleado
         FROM tab_usuario u
         JOIN tab_perfil_permiso p ON p.id = u.perfil_id
    LEFT JOIN tab_empleado e ON e.usuario_id = u.id
        WHERE u.id = $1
          FOR UPDATE OF u`,
      [usuarioId],
    );
    if (!f) return null;
    return {
      id: Number(f.id),
      usuario: String(f.usuario),
      perfilId: Number(f.perfil_id),
      rolPerfil: f.rol_asociado as Rol,
      estado: f.estado as CuentaBloqueada['estado'],
      version: Number(f.version),
      rolEmpleado: f.rol_empleado == null ? null : (f.rol_empleado as Rol),
    };
  }

  async bloquearGerentesActivos(): Promise<number[]> {
    const filas: Fila[] = await this.em.query(
      `SELECT u.id
         FROM tab_usuario u
         JOIN tab_perfil_permiso p ON p.id = u.perfil_id
        WHERE p.rol_asociado = 'GERENTE' AND u.estado = 'ACTIVA'
     ORDER BY u.id
          FOR UPDATE OF u`,
    );
    return filas.map((f) => Number(f.id));
  }

  async actualizar(usuarioId: number, perfilId: number, contrasenaHash: string | null): Promise<number> {
    // Con UPDATE ... RETURNING, el driver de PostgreSQL devuelve [filas, cantidad].
    const [[f]]: [Fila[], number] = await this.em.query(
      `UPDATE tab_usuario
          SET perfil_id = $2, contrasena_hash = COALESCE($3, contrasena_hash), version = version + 1
        WHERE id = $1
    RETURNING version`,
      [usuarioId, perfilId, contrasenaHash],
    );
    return Number(f.version);
  }

  async desactivar(usuarioId: number): Promise<void> {
    await this.em.query(
      `UPDATE tab_usuario
          SET estado = 'INACTIVA', fecha_desactivacion = NOW(), version = version + 1
        WHERE id = $1`,
      [usuarioId],
    );
  }
}

export class ConsultaCuentasTypeORM implements ConsultaCuentas {
  constructor(private readonly ds: DataSource) {}

  async listar(criterio?: string): Promise<FilaCuenta[]> {
    // % y _ escritos se buscan como texto, no como comodines.
    const patron = criterio ? `%${criterio.replace(/[\\%_]/g, (c) => `\\${c}`)}%` : null;
    const filas: Fila[] = await this.ds.query(
      `SELECT u.id, u.usuario, u.nombre_completo, u.estado, u.ultimo_ingreso, u.perfil_id, u.version, u.fecha_desactivacion,
              p.nombre_perfil, e.codigo, e.rol AS rol_empleado
         FROM tab_usuario u
         JOIN tab_perfil_permiso p ON p.id = u.perfil_id
    LEFT JOIN tab_empleado e ON e.usuario_id = u.id
        WHERE $1::text IS NULL OR u.nombre_completo ILIKE $1 OR u.usuario ILIKE $1
     ORDER BY u.nombre_completo, u.id`,
      [patron],
    );
    return filas.map((f) => ({
      id: Number(f.id),
      usuario: String(f.usuario),
      nombreCompleto: String(f.nombre_completo),
      perfil: String(f.nombre_perfil),
      estado: f.estado as FilaCuenta['estado'],
      codigoEmpleado: f.codigo == null ? null : String(f.codigo),
      // TIMESTAMPTZ llega como Date; se envía en ISO y la pantalla lo muestra en hora de Perú.
      ultimoIngreso: f.ultimo_ingreso == null ? null : new Date(f.ultimo_ingreso as string | Date).toISOString(),
      perfilId: Number(f.perfil_id),
      rolEmpleado: f.rol_empleado == null ? null : (f.rol_empleado as Rol),
      version: Number(f.version),
      fechaDesactivacion:
        f.fecha_desactivacion == null ? null : new Date(f.fecha_desactivacion as string | Date).toISOString(),
    }));
  }

  async empleadosSinCuenta(): Promise<EmpleadoSinCuenta[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT id, codigo, nombre_completo, rol FROM tab_empleado WHERE usuario_id IS NULL ORDER BY nombre_completo`,
    );
    return filas.map((f) => ({
      id: Number(f.id),
      codigo: String(f.codigo),
      nombreCompleto: String(f.nombre_completo),
      rol: f.rol as Rol,
    }));
  }

  async perfiles(): Promise<OpcionPerfil[]> {
    const filas: Fila[] = await this.ds.query(
      `SELECT id, nombre_perfil, rol_asociado FROM tab_perfil_permiso ORDER BY nombre_perfil`,
    );
    return filas.map(aPerfil);
  }
}
