import { ErrorAutenticacion } from '../../dominio/compartido/errores';
import type { CodigoModulo, Rol, UsuarioAutenticado } from '../../dominio/seguridad/permisos';

// Rol y módulos actuales del perfil de una cuenta ACTIVA, leídos de Tab_usuario y Tab_PRF; null si no está activa.
export interface ConsultaEstadoCuenta {
  permisosVigentes(usuarioId: number): Promise<{ rol: Rol; modulos: CodigoModulo[] } | null>;
}

// CU-SEG-06: una cuenta desactivada pierde sus sesiones abiertas aunque su JWT no haya vencido.
// CU-SEG-09: los cambios del perfil se aplican a las sesiones abiertas en la siguiente petición.
export class VerificarSesion {
  constructor(private readonly cuentas: ConsultaEstadoCuenta) {}

  async ejecutar(usuario: UsuarioAutenticado): Promise<UsuarioAutenticado> {
    const vigentes = await this.cuentas.permisosVigentes(usuario.id);
    if (!vigentes) throw new ErrorAutenticacion('Sesión no válida o expirada.');
    return { ...usuario, rol: vigentes.rol, modulos: vigentes.modulos };
  }
}
