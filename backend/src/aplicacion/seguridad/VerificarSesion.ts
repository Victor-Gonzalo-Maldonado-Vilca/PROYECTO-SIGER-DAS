import { ErrorAutenticacion } from '../../dominio/compartido/errores';

// Estado de la cuenta del token, leído de Tab_usuario.
export interface ConsultaEstadoCuenta {
  cuentaActiva(usuarioId: number): Promise<boolean>;
}

// CU-SEG-06: una cuenta desactivada pierde sus sesiones abiertas aunque su JWT no haya vencido.
export class VerificarSesion {
  constructor(private readonly cuentas: ConsultaEstadoCuenta) {}

  async ejecutar(usuarioId: number): Promise<void> {
    if (!(await this.cuentas.cuentaActiva(usuarioId))) {
      throw new ErrorAutenticacion('Sesión no válida o expirada.');
    }
  }
}
