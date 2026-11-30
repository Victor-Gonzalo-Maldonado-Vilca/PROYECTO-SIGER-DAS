import { errorSueldoYaEliminado, exigirGerente } from '../../dominio/personal/Sueldo';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

export interface ResultadoEliminacionSueldo {
  codigo: 'MSG-128';
  mensaje: string;
}

// ILA-0047 / CU-PER-08 — Eliminar registro de sueldo de empleado (EDU-0011, MOD-21).
export class EliminarSueldo {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(sueldoId: number, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoEliminacionSueldo> {
    const usuario = autorizar(usuarioSesion, Modulos.PERSONAL);
    exigirGerente(usuario, 'Acceso denegado. Solo el perfil Gerente puede eliminar registros de sueldo.');

    // Paso 9: la transacción termina aquí (COMMIT) y la conexión vuelve al pool.
    return this.uow.ejecutar(async (r) => {
      // Paso 5: el bloqueo ordena dos eliminaciones simultáneas y espera a un pago en curso (ILA-0048).
      const sueldo = await r.sueldos.bloquear(sueldoId);
      if (!sueldo) throw errorSueldoYaEliminado();
      await r.sueldos.eliminar(sueldoId);
      // El registro desaparece: la auditoría conserva qué se borró.
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ELIMINAR_SUELDO',
        entidad: 'Tab_sueldo_empleado',
        entidadId: sueldoId,
        detalle: { ilacion: 'ILA-0047', empleadoId: sueldo.empleadoId, monto: sueldo.monto, fechaVigencia: sueldo.fechaVigencia },
      });
      return { codigo: 'MSG-128', mensaje: 'El registro de sueldo ha sido eliminado exitosamente.' };
    });
  }
}
