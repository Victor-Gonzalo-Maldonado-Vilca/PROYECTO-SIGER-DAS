import { errorDniDuplicado, validarRegistroEmpleado } from '../../dominio/personal/Empleado';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

export interface ResultadoRegistroEmpleado {
  codigo: 'MSG-89';
  mensaje: string;
  empleadoId: number;
  codigoEmpleado: string;
}

// ILA-0027 / CU-PER-01 — Registrar Empleado (EDU-0007). Clase de control: GestorPersonal.
export class RegistrarEmpleado {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(
    entrada: Record<string, unknown>,
    usuarioSesion: UsuarioAutenticado | undefined,
  ): Promise<ResultadoRegistroEmpleado> {
    const usuario = autorizar(usuarioSesion, Modulos.PERSONAL);
    const { sueldo, ...datos } = validarRegistroEmpleado(entrada);

    // Pasos 9 y 10 en una transacción: si falla el sueldo, tampoco queda el empleado.
    return this.uow.ejecutar(async (r) => {
      if (await r.personal.existeDni(datos.dni)) throw errorDniDuplicado();
      const { id, codigo } = await r.personal.registrar(datos);
      await r.personal.registrarSueldoVigente(id, sueldo);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'REGISTRAR_EMPLEADO',
        entidad: 'Tab_empleado',
        entidadId: id,
        detalle: { ilacion: 'ILA-0027', dni: datos.dni, rol: datos.rol },
      });
      return {
        codigo: 'MSG-89',
        mensaje: 'El empleado ha sido registrado exitosamente en el sistema.',
        empleadoId: id,
        codigoEmpleado: codigo,
      };
    });
  }
}
