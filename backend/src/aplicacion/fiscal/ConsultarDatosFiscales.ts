import { errorSinDatosFiscales, type DatosFiscalesGuardados } from '../../dominio/fiscal/DatosFiscales';
import type { ConsultaDatosFiscales } from '../../dominio/fiscal/repositorios';
import type { UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizarGestionFiscal } from './RegistrarDatosFiscales';

export interface ResultadoConsultaFiscal {
  codigo?: 'MSG-02';
  mensaje?: string;
  datos: DatosFiscalesGuardados | null;
}

/** ILA-0072 — Visualización de datos fiscales (INT-072, TBL-10). Sin datos: MSG-02 y registro inicial. */
export class ConsultarDatosFiscales {
  constructor(private readonly consulta: ConsultaDatosFiscales) {}

  async ejecutar(usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoConsultaFiscal> {
    autorizarGestionFiscal(usuarioSesion);
    const datos = await this.consulta.vigente();
    if (!datos) {
      const error = errorSinDatosFiscales();
      return { codigo: 'MSG-02', mensaje: error.message, datos: null };
    }
    return { datos };
  }
}
