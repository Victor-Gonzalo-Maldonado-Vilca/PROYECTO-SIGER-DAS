import {
  errorCuentaInexistente,
  errorCuentaNoDesactivable,
  errorUltimoGerenteDesactivar,
} from '../../dominio/seguridad/Cuenta';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from './autorizar';

export interface ResultadoDesactivacionCuenta {
  codigo: 'MSG-161';
  mensaje: string;
}

// ILA-0070 / CU-SEG-06 — Desactivar cuenta de usuario (EDU-0017): baja lógica, sin borrar el registro ni su historial.
export class DesactivarCuenta {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(usuarioId: number, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoDesactivacionCuenta> {
    const usuario = autorizar(usuarioSesion, Modulos.SEGURIDAD);

    return this.uow.ejecutar(async (r) => {
      // Mismo orden de bloqueos que ILA-0069: primero los Gerentes activos, luego la cuenta.
      const gerentes = await r.cuentas.bloquearGerentesActivos();
      const cuenta = await r.cuentas.bloquearCuenta(usuarioId);
      if (!cuenta) throw errorCuentaInexistente();
      // Paso 6: ni la propia cuenta ni una ya inactiva (MSG-160).
      if (cuenta.id === usuario.id || cuenta.estado !== 'ACTIVA') throw errorCuentaNoDesactivable();
      // RN-SEG-10: siempre queda al menos una cuenta activa de Gerente.
      if (cuenta.rolPerfil === Rol.GERENTE && !gerentes.some((id) => id !== cuenta.id)) throw errorUltimoGerenteDesactivar();

      await r.cuentas.desactivar(cuenta.id);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'DESACTIVAR_CUENTA',
        entidad: 'Tab_usuario',
        entidadId: cuenta.id,
        detalle: { ilacion: 'ILA-0070', usuario: cuenta.usuario },
      });
      return {
        codigo: 'MSG-161',
        mensaje: 'La cuenta de usuario ha sido desactivada exitosamente. El usuario ya no podrá iniciar sesión.',
      };
    });
  }
}
