import type { ConsultaSueldos } from '../../dominio/personal/repositorios';
import { exigirGerente, type FilaSueldo, type OpcionEmpleado } from '../../dominio/personal/Sueldo';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from '../seguridad/autorizar';

// INT-044 Gestión de Sueldos: TBL-33 y SEL-26 (solo lectura, solo el Gerente).
export class ConsultarSueldos {
  constructor(private readonly consulta: ConsultaSueldos) {}

  async listar(usuarioSesion: UsuarioAutenticado | undefined): Promise<FilaSueldo[]> {
    exigirGerente(autorizar(usuarioSesion, Modulos.PERSONAL), 'Acceso denegado. Solo el perfil Gerente puede consultar sueldos.');
    return this.consulta.listar();
  }

  async empleados(usuarioSesion: UsuarioAutenticado | undefined): Promise<OpcionEmpleado[]> {
    exigirGerente(autorizar(usuarioSesion, Modulos.PERSONAL), 'Acceso denegado. Solo el perfil Gerente puede consultar sueldos.');
    return this.consulta.empleados();
  }
}
