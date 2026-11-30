import type { FilaPerfil, ModuloCatalogo } from '../../dominio/seguridad/Perfil';
import type { ConsultaPerfiles } from '../../dominio/seguridad/repositorios';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from './autorizar';

// ILA-0031 (INT-031): TBL-26 y el catálogo de CHK-01 (solo lectura).
export class ConsultarPerfiles {
  constructor(private readonly consulta: ConsultaPerfiles) {}

  async listar(usuarioSesion: UsuarioAutenticado | undefined): Promise<FilaPerfil[]> {
    autorizar(usuarioSesion, Modulos.SEGURIDAD);
    return this.consulta.listar();
  }

  async modulos(usuarioSesion: UsuarioAutenticado | undefined): Promise<ModuloCatalogo[]> {
    autorizar(usuarioSesion, Modulos.SEGURIDAD);
    return this.consulta.modulos();
  }
}
