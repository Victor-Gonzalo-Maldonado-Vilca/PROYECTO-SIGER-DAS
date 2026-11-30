import {
  errorPerfilConCuentasActivas,
  errorPerfilConCuentasActivasAlConfirmar,
  errorPerfilConHistorial,
  errorPerfilInexistente,
  errorPerfilProtegido,
  PERFIL_PROTEGIDO,
} from '../../dominio/seguridad/Perfil';
import type { RepositorioPerfiles } from '../../dominio/seguridad/repositorios';
import { Modulos, type Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from './autorizar';

export interface PerfilEliminable {
  codigo: string;
  nombre: string;
  rol: Rol;
}

export interface ResultadoEliminacionPerfil {
  codigo: 'MSG-102';
  mensaje: string;
}

// ILA-0034 / CU-SEG-10 — Eliminar perfil de permisos (EDU-0008, INT-034): borrado físico solo sin cuentas (RN-SEG-16).
export class EliminarPerfil {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  // BTN-49 (pasos 5 a 7): valida antes de abrir MOD-13 y devuelve los datos de LBL-18.
  async verificar(perfilId: number, usuarioSesion: UsuarioAutenticado | undefined): Promise<PerfilEliminable> {
    autorizar(usuarioSesion, Modulos.SEGURIDAD);
    return this.uow.ejecutar(async (r) => {
      const perfil = await bloquearEliminable(r.perfiles, perfilId, errorPerfilConCuentasActivas);
      return { codigo: perfil.codigo, nombre: perfil.nombre, rol: perfil.rol };
    });
  }

  // BTN-50 (ESP-0034 pasos 5 y 6): vuelve a contar las cuentas por si cambiaron mientras MOD-13 estaba abierto.
  async ejecutar(perfilId: number, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoEliminacionPerfil> {
    const usuario = autorizar(usuarioSesion, Modulos.SEGURIDAD);
    return this.uow.ejecutar(async (r) => {
      const perfil = await bloquearEliminable(r.perfiles, perfilId, errorPerfilConCuentasActivasAlConfirmar);
      await r.perfiles.eliminar(perfil.id);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ELIMINAR_PERFIL',
        entidad: 'Tab_perfil_permiso',
        entidadId: perfil.id,
        detalle: { ilacion: 'ILA-0034', codigo: perfil.codigo, nombre: perfil.nombre, rol: perfil.rol, modulos: perfil.modulos },
      });
      return {
        codigo: 'MSG-102',
        mensaje: 'El perfil de permisos ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse.',
      };
    });
  }
}

// El perfil queda bloqueado (FOR UPDATE) hasta el fin de la transacción: no se le pueden asignar cuentas mientras tanto.
async function bloquearEliminable(perfiles: RepositorioPerfiles, perfilId: number, errorActivas: () => Error) {
  const perfil = await perfiles.bloquearPerfil(perfilId);
  if (!perfil) throw errorPerfilInexistente();
  if (perfil.codigo === PERFIL_PROTEGIDO) throw errorPerfilProtegido();
  const cuentas = await perfiles.contarCuentasDelPerfil(perfil.id);
  if (cuentas.activas > 0) throw errorActivas();
  if (cuentas.inactivas > 0) throw errorPerfilConHistorial();
  return perfil;
}
