import { errorProveedorInexistente } from '../../dominio/proveedores/Proveedor';
import type { ConsultaProveedores, FilaProveedor, Rubro } from '../../dominio/proveedores/repositorios';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from '../seguridad/autorizar';

/** ILA-0024 Consultar Proveedor: solo lectura. */
export class ConsultarProveedores {
  constructor(private readonly consulta: ConsultaProveedores) {}

  /** TBL-24 con INP-46 (nombre o RUC); sin criterio devuelve todos. */
  async listar(usuarioSesion: UsuarioAutenticado | undefined, texto?: unknown): Promise<FilaProveedor[]> {
    autorizar(usuarioSesion, Modulos.PROVEEDORES);
    const criterio = typeof texto === 'string' && texto.trim() ? texto.trim() : undefined;
    return this.consulta.listar(criterio);
  }

  /** BTN-36 Ver Detalle (MOD-05 modal). */
  async detalle(usuarioSesion: UsuarioAutenticado | undefined, proveedorId: number): Promise<FilaProveedor> {
    autorizar(usuarioSesion, Modulos.PROVEEDORES);
    const proveedor = await this.consulta.detalle(proveedorId);
    if (!proveedor) throw errorProveedorInexistente();
    return proveedor;
  }

  /** SEL-15. */
  async rubros(usuarioSesion: UsuarioAutenticado | undefined): Promise<Rubro[]> {
    autorizar(usuarioSesion, Modulos.PROVEEDORES);
    return this.consulta.rubros();
  }
}
