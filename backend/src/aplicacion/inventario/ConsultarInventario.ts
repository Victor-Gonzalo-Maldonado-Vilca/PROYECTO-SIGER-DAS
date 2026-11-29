import { ErrorDominio } from '../../dominio/compartido/errores';
import type { TipoDestino } from '../../dominio/inventario/Inventario';
import type {
  ConsultaInventario,
  Destinatario,
  FilaCategoria,
  FilaMovimiento,
  FilaProducto,
} from '../../dominio/inventario/repositorios';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from '../seguridad/autorizar';

/**
 * CU-INV-06 — Consultar inventario y kardex, y listados de apoyo (TBL-27, SEL-27,
 * SEL-41, SEL-44). Solo lectura (RN-INV-08). Todos los perfiles con MOD-03.
 */
export class ConsultarInventario {
  constructor(private readonly consulta: ConsultaInventario) {}

  async categorias(usuario: UsuarioAutenticado | undefined): Promise<FilaCategoria[]> {
    autorizar(usuario, Modulos.INVENTARIO);
    return this.consulta.listarCategorias();
  }

  /** TBL-47 con INP-96 (nombre o código) y SEL-42 (categoría). */
  async productos(usuario: UsuarioAutenticado | undefined, texto?: unknown, categoriaId?: unknown): Promise<FilaProducto[]> {
    autorizar(usuario, Modulos.INVENTARIO);
    const criterio = typeof texto === 'string' && texto.trim() ? texto.trim() : undefined;
    const categoria = Number(categoriaId);
    return this.consulta.listarProductos({
      texto: criterio,
      categoriaId: Number.isInteger(categoria) && categoria > 0 ? categoria : undefined,
    });
  }

  /** BTN-96 Ver historial: TBL-48 en orden cronológico descendente. */
  async kardex(
    usuario: UsuarioAutenticado | undefined,
    productoId: number,
  ): Promise<{ producto: FilaProducto; movimientos: FilaMovimiento[] }> {
    autorizar(usuario, Modulos.INVENTARIO);
    const resultado = await this.consulta.kardex(productoId);
    if (!resultado) throw new ErrorDominio('NO-ENCONTRADO', 'El producto no existe.');
    return resultado;
  }

  /** SEL-44: nómina según el destino elegido en SEL-43. */
  async destinatarios(usuario: UsuarioAutenticado | undefined, tipo: unknown): Promise<Destinatario[]> {
    autorizar(usuario, Modulos.INVENTARIO);
    const destino = String(tipo ?? '').toUpperCase();
    if (destino !== 'MECANICO' && destino !== 'CLIENTE') {
      throw new ErrorDominio('MSG-167', 'Seleccione el destino de la salida: Mecánico o Cliente.', 'destinoTipo');
    }
    return this.consulta.destinatarios(destino as TipoDestino);
  }
}
