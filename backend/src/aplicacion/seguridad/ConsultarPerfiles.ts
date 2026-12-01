import { leerCriterioPerfiles, type FilaPerfil, type ModuloCatalogo } from '../../dominio/seguridad/Perfil';
import type { ConsultaPerfiles } from '../../dominio/seguridad/repositorios';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from './autorizar';

// ILA-0031 / ILA-0032 (INT-031 / INT-032): TBL-26 con su buscador INP-58 y el catálogo de CHK-01 y MOD-11 (solo lectura).
export class ConsultarPerfiles {
  constructor(private readonly consulta: ConsultaPerfiles) {}

  // ILA-0032 pasos 2 a 9: sin coincidencias la pantalla muestra MSG-99; sin perfiles, MSG-98.
  async listar(usuarioSesion: UsuarioAutenticado | undefined, criterio?: unknown): Promise<FilaPerfil[]> {
    autorizar(usuarioSesion, Modulos.SEGURIDAD);
    return this.consulta.listar(leerCriterioPerfiles(criterio));
  }

  async modulos(usuarioSesion: UsuarioAutenticado | undefined): Promise<ModuloCatalogo[]> {
    autorizar(usuarioSesion, Modulos.SEGURIDAD);
    return this.consulta.modulos();
  }
}
