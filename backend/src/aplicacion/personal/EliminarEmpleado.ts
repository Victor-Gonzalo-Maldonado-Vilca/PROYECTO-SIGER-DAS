import { errorEmpleadoConReferencias, errorEmpleadoNoEncontrado } from '../../dominio/personal/Empleado';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

export interface ResultadoEliminacionEmpleado {
  codigo: 'MSG-93';
  mensaje: string;
}

// ILA-0030 / CU-PER-04 — Eliminar Empleado (EDU-0007), tras BTN-45 en MOD-10.
export class EliminarEmpleado {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(empleadoId: number, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoEliminacionEmpleado> {
    const usuario = autorizar(usuarioSesion, Modulos.PERSONAL);

    // El bloqueo FOR UPDATE impide que otra sesión edite o elimine al empleado mientras se verifica.
    return this.uow.ejecutar(async (r) => {
      const empleado = await r.personal.bloquear(empleadoId);
      if (!empleado) throw errorEmpleadoNoEncontrado();
      const referencias = await r.personal.referencias(empleadoId);
      if (referencias.length > 0) throw errorEmpleadoConReferencias();

      await r.personal.eliminar(empleadoId);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ELIMINAR_EMPLEADO',
        entidad: 'Tab_empleado',
        entidadId: empleadoId,
        // La fila desaparece: la auditoría conserva quién era.
        detalle: {
          ilacion: 'ILA-0030',
          codigo: empleado.codigo,
          nombreCompleto: empleado.nombreCompleto,
          dni: empleado.dni,
          rol: empleado.rol,
        },
      });
      return {
        codigo: 'MSG-93',
        mensaje: 'El registro del empleado ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse.',
      };
    });
  }
}
