import {
  errorEmpleadoModificado,
  errorEmpleadoNoEncontrado,
  validarActualizacionEmpleado,
} from '../../dominio/personal/Empleado';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

export interface ResultadoActualizacionEmpleado {
  codigo: 'MSG-92';
  mensaje: string;
  version: number;
}

// ILA-0029 / CU-PER-03 — Actualizar Empleado (EDU-0007). Clase de control: GestorPersonal.
export class ActualizarEmpleado {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(
    empleadoId: number,
    entrada: Record<string, unknown>,
    usuarioSesion: UsuarioAutenticado | undefined,
  ): Promise<ResultadoActualizacionEmpleado> {
    const usuario = autorizar(usuarioSesion, Modulos.PERSONAL);
    const { sueldo, ...datos } = validarActualizacionEmpleado(entrada);
    const versionVista = Number(entrada.version);

    // Paso 12: empleado y sueldo vigente en una sola transacción.
    return this.uow.ejecutar(async (r) => {
      const actual = await r.personal.bloquear(empleadoId);
      if (!actual) throw errorEmpleadoNoEncontrado();
      if (actual.version !== versionVista) throw errorEmpleadoModificado();

      const version = await r.personal.actualizar(empleadoId, datos);
      if (actual.sueldo !== sueldo) await r.personal.actualizarSueldoVigente(empleadoId, sueldo);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ACTUALIZAR_EMPLEADO',
        entidad: 'Tab_empleado',
        entidadId: empleadoId,
        detalle: {
          ilacion: 'ILA-0029',
          antes: { direccion: actual.direccion, telefono: actual.telefono, cargo: actual.cargo, sueldo: actual.sueldo },
          despues: { ...datos, sueldo },
        },
      });
      return { codigo: 'MSG-92', mensaje: 'Los datos del empleado han sido actualizados exitosamente.', version };
    });
  }
}
