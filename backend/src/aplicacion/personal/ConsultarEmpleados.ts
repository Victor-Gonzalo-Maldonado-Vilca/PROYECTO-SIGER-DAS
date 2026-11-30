import {
  errorEmpleadoNoEncontrado,
  validarCriterioBusqueda,
  type DetalleEmpleado,
  type FilaEmpleado,
} from '../../dominio/personal/Empleado';
import type { ConsultaPersonal } from '../../dominio/personal/repositorios';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from '../seguridad/autorizar';

// ILA-0028 / CU-PER-02 — Consultar Empleado (EDU-0007). Solo lectura.
export class ConsultarEmpleados {
  constructor(private readonly consulta: ConsultaPersonal) {}

  // Pasos 2 a 5: sin criterio lista todos (también BTN-16); con criterio filtra (BTN-13).
  async listar(usuarioSesion: UsuarioAutenticado | undefined, criterio?: string): Promise<FilaEmpleado[]> {
    autorizar(usuarioSesion, Modulos.PERSONAL);
    if (criterio === undefined) return this.consulta.listar();
    return this.consulta.listar(validarCriterioBusqueda(criterio));
  }

  // Pasos 6 y 7: BTN-42 abre MOD-08.
  async detalle(usuarioSesion: UsuarioAutenticado | undefined, empleadoId: number): Promise<DetalleEmpleado> {
    autorizar(usuarioSesion, Modulos.PERSONAL);
    const empleado = await this.consulta.detalle(empleadoId);
    if (!empleado) throw errorEmpleadoNoEncontrado();
    return empleado;
  }
}
