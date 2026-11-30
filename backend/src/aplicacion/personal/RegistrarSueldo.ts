import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import {
  errorEmpleadoInexistente,
  errorSueldoVigenteDuplicado,
  exigirGerente,
  validarRegistroSueldo,
} from '../../dominio/personal/Sueldo';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

export interface ResultadoRegistroSueldo {
  codigo: 'MSG-125';
  mensaje: string;
  sueldoId: number;
}

// ILA-0044 / CU-PER-05 — Registrar sueldo base de empleado (EDU-0011).
export class RegistrarSueldo {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoRegistroSueldo> {
    const usuario = autorizar(usuarioSesion, Modulos.PERSONAL);
    exigirGerente(usuario, 'Acceso denegado. Solo el perfil Gerente puede registrar sueldos base.');
    const datos = validarRegistroSueldo(entrada);

    return this.uow.ejecutar(async (r) => {
      // Bloquear al empleado ordena dos registros simultáneos y evita asignar sueldo a uno que se está eliminando.
      if (!(await r.personal.bloquear(datos.empleadoId))) throw errorEmpleadoInexistente();
      if (await r.sueldos.tieneSueldoVigente(datos.empleadoId)) throw errorSueldoVigenteDuplicado();
      const sueldoId = await r.sueldos.registrar(datos);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'REGISTRAR_SUELDO',
        entidad: 'Tab_sueldo_empleado',
        entidadId: sueldoId,
        detalle: { ilacion: 'ILA-0044', empleadoId: datos.empleadoId, monto: datos.monto, fechaVigencia: datos.fechaVigencia },
      });
      return { codigo: 'MSG-125', mensaje: 'El sueldo base del empleado ha sido registrado exitosamente.', sueldoId };
    });
  }
}
