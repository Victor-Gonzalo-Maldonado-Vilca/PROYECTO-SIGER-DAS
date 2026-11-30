import { leerCriterioCuentas, type EmpleadoSinCuenta, type FilaCuenta, type OpcionPerfil } from '../../dominio/seguridad/Cuenta';
import type { ConsultaCuentas } from '../../dominio/seguridad/repositorios';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from './autorizar';

// ILA-0067 / ILA-0068 (INT-067 / INT-068): TBL-44/TBL-45 con su buscador, LBL-40 y las opciones del formulario (solo lectura).
export class ConsultarCuentas {
  constructor(private readonly consulta: ConsultaCuentas) {}

  // ILA-0068 pasos 3 a 5: sin criterio lista todas las cuentas; sin coincidencias la pantalla muestra MSG-156.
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
