import type { ConsultaTiposTransaccion } from '../../dominio/finanzas/repositorios';
import { errorTipoInexistente, esEstadoTipo } from '../../dominio/finanzas/TipoTransaccionNegocio';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from '../seguridad/autorizar';

/** ILA-0009 Consultar tipos de transacción: solo lectura. */
export class ConsultarTiposTransaccion {
  constructor(private readonly consulta: ConsultaTiposTransaccion) {}

  /** TBL-09 filtrada por INP-12 y SEL-07; un filtro vacío o inválido se ignora. */
  async listar(usuarioSesion: UsuarioAutenticado | undefined, filtro: { nombre?: unknown; estado?: unknown }) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    const nombre = typeof filtro.nombre === 'string' ? filtro.nombre.trim() : '';
    return this.consulta.listar({
      nombre: nombre || undefined,
      estado: esEstadoTipo(filtro.estado) ? filtro.estado : undefined,
    });
  }

  /** BTN-14 Ver Detalle (MOD-01 modal). */
  async detalle(usuarioSesion: UsuarioAutenticado | undefined, tipoId: number) {
    autorizar(usuarioSesion, Modulos.FINANCIERO);
    const tipo = await this.consulta.detalle(tipoId);
    if (!tipo) throw errorTipoInexistente();
    return tipo;
  }
}
