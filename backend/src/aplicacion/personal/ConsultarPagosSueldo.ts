import type { ConsultaPagosSueldo } from '../../dominio/personal/repositorios';
import { exigirGerente, type EmpleadoConSueldo, type FilaPago } from '../../dominio/personal/Sueldo';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from '../seguridad/autorizar';

const ACCESO = 'Acceso denegado. Solo el perfil Gerente puede consultar el historial de pagos.';

// INT-048: TBL-34 y SEL-26 con sueldo vigente (solo lectura, solo el Gerente).
export class ConsultarPagosSueldo {
  constructor(private readonly consulta: ConsultaPagosSueldo) {}

  async listar(usuarioSesion: UsuarioAutenticado | undefined): Promise<FilaPago[]> {
    exigirGerente(autorizar(usuarioSesion, Modulos.PERSONAL), ACCESO);
    return this.consulta.listar();
  }

  async empleadosConSueldo(usuarioSesion: UsuarioAutenticado | undefined): Promise<EmpleadoConSueldo[]> {
    exigirGerente(autorizar(usuarioSesion, Modulos.PERSONAL), ACCESO);
    return this.consulta.empleadosConSueldo();
  }
}
