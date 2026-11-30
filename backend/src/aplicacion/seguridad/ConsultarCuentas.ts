import { leerCriterioCuentas, type EmpleadoSinCuenta, type FilaCuenta, type OpcionPerfil } from '../../dominio/seguridad/Cuenta';
import type { ConsultaCuentas } from '../../dominio/seguridad/repositorios';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from './autorizar';

// ILA-0067 / INT-067: TBL-44 con SEL-41 y las opciones del formulario (solo lectura).
export class ConsultarCuentas {
  constructor(private readonly consulta: ConsultaCuentas) {}

  // Pasos 3 y 4: sin criterio lista todas las cuentas.
  async listar(usuarioSesion: UsuarioAutenticado | undefined, criterio?: unknown): Promise<FilaCuenta[]> {
    autorizar(usuarioSesion, Modulos.SEGURIDAD);
    return this.consulta.listar(leerCriterioCuentas(criterio));
  }

  // Selector de empleados sin cuenta y SEL-37.
  async opciones(
    usuarioSesion: UsuarioAutenticado | undefined,
  ): Promise<{ empleados: EmpleadoSinCuenta[]; perfiles: OpcionPerfil[] }> {
    autorizar(usuarioSesion, Modulos.SEGURIDAD);
    const [empleados, perfiles] = await Promise.all([this.consulta.empleadosSinCuenta(), this.consulta.perfiles()]);
    return { empleados, perfiles };
  }
}
