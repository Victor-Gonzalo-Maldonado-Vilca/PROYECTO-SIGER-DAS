import type { FilaEmpleado } from '../../dominio/personal/Empleado';
import type { ConsultaPersonal } from '../../dominio/personal/repositorios';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from '../seguridad/autorizar';

// ILA-0027 paso 2: TBL-25 de INT-027; la búsqueda y el detalle llegan con ILA-0028.
export class ConsultarEmpleados {
  constructor(private readonly consulta: ConsultaPersonal) {}

  async listar(usuarioSesion: UsuarioAutenticado | undefined): Promise<FilaEmpleado[]> {
    autorizar(usuarioSesion, Modulos.PERSONAL);
    return this.consulta.listar();
  }
}
