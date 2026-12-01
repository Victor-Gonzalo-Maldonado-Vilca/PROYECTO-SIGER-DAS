import {
  errorSueldoInexistente,
  exigirGerente,
  validarActualizacionSueldo,
} from '../../dominio/personal/Sueldo';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

export interface ResultadoActualizacionSueldo {
  codigo: 'MSG-116';
  mensaje: string;
}

// ILA-0046 / CU-PER-07 — Actualizar sueldo de empleado (EDU-0011, MOD-20).
export class ActualizarSueldo {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(
    sueldoId: number,
    entrada: Record<string, unknown>,
    usuarioSesion: UsuarioAutenticado | undefined,
  ): Promise<ResultadoActualizacionSueldo> {
    const usuario = autorizar(usuarioSesion, Modulos.PERSONAL);
    exigirGerente(usuario, 'Acceso denegado. Solo el perfil Gerente puede modificar sueldos de empleados.');
    const datos = validarActualizacionSueldo(entrada);

    return this.uow.ejecutar(async (r) => {
      // Paso 8: el bloqueo impide que ILA-0047 lo borre entre la verificación y el UPDATE.
      const anterior = await r.sueldos.bloquear(sueldoId);
      if (!anterior) throw errorSueldoInexistente();
      await r.sueldos.actualizar(sueldoId, datos);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ACTUALIZAR_SUELDO',
        entidad: 'Tab_sueldo_empleado',
        entidadId: sueldoId,
        detalle: {
          ilacion: 'ILA-0046',
          empleadoId: anterior.empleadoId,
          anterior: { monto: anterior.monto, fechaVigencia: anterior.fechaVigencia },
          nuevo: datos,
        },
      });
      return { codigo: 'MSG-116', mensaje: 'El sueldo del empleado ha sido actualizado exitosamente.' };
    });
  }
}
