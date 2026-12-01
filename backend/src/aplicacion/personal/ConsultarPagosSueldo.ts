import type { ConsultaPagosSueldo } from '../../dominio/personal/repositorios';
import {
  exigirGerente,
  validarFiltroPagos,
  type EmpleadoConSueldo,
  type FilaPago,
} from '../../dominio/personal/Sueldo';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from '../seguridad/autorizar';

const ACCESO = 'Acceso denegado. Solo el perfil Gerente puede consultar el historial de pagos.';

// ILA-0045 / INT-045: historial TBL-34 con filtros, y SEL-26 de INT-048 (solo lectura, solo el Gerente).
export class ConsultarPagosSueldo {
  constructor(private readonly consulta: ConsultaPagosSueldo) {}

  // Pasos 2 y 5 a 9: sin filtros lista todo (también BTN-16); con filtros, BTN-13.
  async listar(usuarioSesion: UsuarioAutenticado | undefined, filtros: Record<string, unknown> = {}): Promise<FilaPago[]> {
    exigirGerente(autorizar(usuarioSesion, Modulos.PERSONAL), ACCESO);
    return this.consulta.listar(validarFiltroPagos(filtros));
  }

  async empleadosConSueldo(usuarioSesion: UsuarioAutenticado | undefined): Promise<EmpleadoConSueldo[]> {
    exigirGerente(autorizar(usuarioSesion, Modulos.PERSONAL), ACCESO);
    return this.consulta.empleadosConSueldo();
  }
}
