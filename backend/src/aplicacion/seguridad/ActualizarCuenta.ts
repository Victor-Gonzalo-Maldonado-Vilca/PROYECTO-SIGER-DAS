import {
  errorCuentaInexistente,
  errorCuentaModificada,
  errorPerfilNoValidoCuenta,
  errorUltimoGerente,
  validarActualizacionCuenta,
} from '../../dominio/seguridad/Cuenta';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from './autorizar';
import type { GeneradorHash } from './RegistrarCuenta';

export interface ResultadoActualizacionCuenta {
  codigo: 'MSG-159';
  mensaje: string;
  version: number;
}

// ILA-0069 / CU-SEG-05 — Actualizar perfil y contraseña de una cuenta (EDU-0017). Usuario y empleado no cambian (RN-SEG-08).
export class ActualizarCuenta {
  constructor(
    private readonly uow: UnidadDeTrabajo,
    private readonly hash: GeneradorHash,
  ) {}

  async ejecutar(
    usuarioId: number,
    entrada: Record<string, unknown>,
    usuarioSesion: UsuarioAutenticado | undefined,
  ): Promise<ResultadoActualizacionCuenta> {
    const usuario = autorizar(usuarioSesion, Modulos.SEGURIDAD);
    const datos = validarActualizacionCuenta(entrada);
    // bcrypt antes de la transacción para no retener los bloqueos.
    const contrasenaHash = datos.contrasena ? await this.hash.generar(datos.contrasena) : null;

    return this.uow.ejecutar(async (r) => {
      // Orden fijo de bloqueos: primero los Gerentes activos, luego la cuenta.
      const gerentes = await r.cuentas.bloquearGerentesActivos();
      const cuenta = await r.cuentas.bloquearCuenta(usuarioId);
      if (!cuenta) throw errorCuentaInexistente();
      if (cuenta.version !== datos.version) throw errorCuentaModificada();

      // MSG-158: el perfil existe y, si la cuenta tiene empleado, corresponde a su rol (decisión de ILA-0067).
      const perfil = await r.cuentas.perfil(datos.perfilId);
      if (!perfil || (cuenta.rolEmpleado !== null && perfil.rol !== cuenta.rolEmpleado)) throw errorPerfilNoValidoCuenta();

      const dejaDeSerGerente = cuenta.estado === 'ACTIVA' && cuenta.rolPerfil === Rol.GERENTE && perfil.rol !== Rol.GERENTE;
      if (dejaDeSerGerente && !gerentes.some((id) => id !== cuenta.id)) throw errorUltimoGerente();

      const version = await r.cuentas.actualizar(cuenta.id, perfil.id, contrasenaHash);
      // RN-SEG-07: solo se registra si cambió la contraseña, nunca su valor.
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ACTUALIZAR_CUENTA',
        entidad: 'Tab_usuario',
        entidadId: cuenta.id,
        detalle: {
          ilacion: 'ILA-0069',
          usuario: cuenta.usuario,
          perfilAnteriorId: cuenta.perfilId,
          perfilNuevo: perfil.nombre,
          contrasenaCambiada: contrasenaHash !== null,
        },
      });
      return { codigo: 'MSG-159', mensaje: 'Los datos de la cuenta han sido actualizados exitosamente.', version };
    });
  }
}
