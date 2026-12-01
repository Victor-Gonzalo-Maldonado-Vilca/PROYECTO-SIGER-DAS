import {
  errorEmpleadoConCuenta,
  errorEmpleadoInexistente,
  errorPerfilNoValido,
  errorUsuarioDuplicado,
  validarRegistroCuenta,
} from '../../dominio/seguridad/Cuenta';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from './autorizar';

// RN-SEG-01: hash irreversible con sal.
export interface GeneradorHash {
  generar(textoPlano: string): Promise<string>;
}

export interface ResultadoRegistroCuenta {
  codigo: 'MSG-155';
  mensaje: string;
  usuarioId: number;
}

// ILA-0067 / CU-SEG-03 — Registrar cuenta de usuario (EDU-0017, INT-067).
export class RegistrarCuenta {
  constructor(
    private readonly uow: UnidadDeTrabajo,
    private readonly hash: GeneradorHash,
  ) {}

  async ejecutar(entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoRegistroCuenta> {
    const usuario = autorizar(usuarioSesion, Modulos.SEGURIDAD);
    const datos = validarRegistroCuenta(entrada);
    // bcrypt es lento a propósito: se calcula antes de abrir la transacción para no retener el bloqueo.
    const contrasenaHash = await this.hash.generar(datos.contrasena);

    return this.uow.ejecutar(async (r) => {
      const empleado = await r.cuentas.bloquearEmpleado(datos.empleadoId);
      if (!empleado) throw errorEmpleadoInexistente();
      if (empleado.usuarioId !== null) throw errorEmpleadoConCuenta();
      const perfil = await r.cuentas.perfil(datos.perfilId);
      if (!perfil || perfil.rol !== empleado.rol) throw errorPerfilNoValido();
      if (await r.cuentas.existeUsuario(datos.usuario)) throw errorUsuarioDuplicado();

      const usuarioId = await r.cuentas.registrar({
        usuario: datos.usuario,
        contrasenaHash,
        nombreCompleto: empleado.nombreCompleto,
        perfilId: perfil.id,
      });
      await r.cuentas.vincularEmpleado(empleado.id, usuarioId);
      // RN-SEG-07: la auditoría nunca guarda la contraseña ni su hash.
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'REGISTRAR_CUENTA',
        entidad: 'Tab_usuario',
        entidadId: usuarioId,
        detalle: { ilacion: 'ILA-0067', usuario: datos.usuario, empleadoId: empleado.id, perfil: perfil.nombre },
      });
      return { codigo: 'MSG-155', mensaje: 'La cuenta de usuario ha sido registrada exitosamente en el sistema.', usuarioId };
    });
  }
}
