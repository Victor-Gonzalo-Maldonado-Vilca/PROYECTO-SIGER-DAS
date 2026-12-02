import { ErrorAutorizacion, ErrorDominio } from '../../dominio/compartido/errores';
import { MENSAJE_SIN_PRODUCTOS_COLOR, type NotificacionStock } from '../../dominio/inventario/AlertasStock';
import { calcularSemaforo, type NivelSemaforo } from '../../dominio/inventario/Inventario';
import type { ConsultaInventario, FilaAlerta, FilaProducto } from '../../dominio/inventario/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';
import { evaluarAlertaStock } from './EvaluarAlertaStock';

const COLORES: NivelSemaforo[] = ['VERDE', 'AMBAR', 'ROJO'];

export interface EstadoStock {
  filas: FilaProducto[];
  /** MSG-137 cuando el color elegido no tiene productos. */
  mensaje?: { codigo: 'MSG-137'; mensaje: string };
}

export interface ResultadoUmbral {
  codigo: 'MSG-135';
  mensaje: string;
  productoId: number;
  umbral: number;
  semaforo: NivelSemaforo;
  notificacion: NotificacionStock | null;
}

const obligatorio = (campo: string, nombre: string) =>
  new ErrorDominio('MSG-133', `El campo ${nombre} es obligatorio. Por favor, complételo para continuar.`, campo);

/** EDU-0012 — Umbral de stock, semáforo y alertas (ILA-0049, ILA-0051; MOD-03). */
export class GestionarAlertasStock {
  constructor(
    private readonly uow: UnidadDeTrabajo,
    private readonly consulta: ConsultaInventario,
  ) {}

  /** ILA-0049: solo el administrador configura umbrales; INSERT o UPDATE según exista. */
  async configurar(entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoUmbral> {
    const usuario = autorizar(usuarioSesion, Modulos.INVENTARIO);
    if (usuario.rol !== Rol.GERENTE) {
      throw new ErrorAutorizacion('Solo el administrador (gerente) puede configurar umbrales de stock.');
    }
    const productoTexto = String(entrada.productoId ?? '').trim();
    const umbralTexto = String(entrada.umbral ?? '').trim();
    if (!productoTexto) throw obligatorio('productoId', 'Producto');
    if (!umbralTexto) throw obligatorio('umbral', 'Umbral mínimo');
    const productoId = Number(productoTexto);
    const umbral = Number(umbralTexto);
    if (!Number.isInteger(umbral) || umbral <= 0 || umbral > 100000) {
      throw new ErrorDominio('MSG-134', 'El umbral ingresado no es válido. Debe ser un valor numérico mayor a cero.', 'umbral');
    }
    if (!Number.isInteger(productoId) || productoId <= 0) {
      throw new ErrorDominio('MSG-166', 'El producto seleccionado no existe.', 'productoId');
    }

    return this.uow.ejecutar(async (r) => {
      const producto = await r.inventario.bloquearProducto(productoId);
      if (!producto) throw new ErrorDominio('MSG-166', 'El producto seleccionado no existe.', 'productoId');
      await r.inventario.configurarUmbral(productoId, umbral);
      // Con el umbral nuevo la alerta se genera o resuelve de inmediato, para que no contradiga al semáforo.
      const notificacion = await evaluarAlertaStock(r.inventario, { ...producto, umbral }, producto.stockActual);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'CONFIGURAR_UMBRAL_STOCK',
        entidad: 'Tab_umbral_stock',
        entidadId: productoId,
        detalle: { casoDeUso: 'ILA-0049', producto: producto.codigo, umbralAnterior: producto.umbral, umbral },
      });
      return {
        codigo: 'MSG-135',
        mensaje: 'El umbral mínimo de stock ha sido configurado exitosamente.',
        productoId,
        umbral,
        semaforo: calcularSemaforo(producto.stockActual, umbral),
        notificacion,
      };
    });
  }

  /** ILA-0051: TBL-35 con SEL-28 (color); sin filtro devuelve todos. */
  async estado(usuario: UsuarioAutenticado | undefined, color?: unknown): Promise<EstadoStock> {
    autorizar(usuario, Modulos.INVENTARIO);
    const filtro = String(color ?? '').toUpperCase();
    const todos = await this.consulta.listarProductos({});
    if (!filtro || filtro === 'TODOS') return { filas: todos };
    if (!(COLORES as string[]).includes(filtro) && filtro !== 'SIN_CONFIGURAR') {
      throw new ErrorDominio('VAL-COLOR', 'Seleccione un color válido: Todos, Verde, Ámbar o Rojo.', 'color');
    }
    const filas = todos.filter((p) => p.semaforo === filtro);
    return filas.length
      ? { filas }
      : { filas, mensaje: { codigo: 'MSG-137', mensaje: MENSAJE_SIN_PRODUCTOS_COLOR } };
  }

  /** TBL-36: historial de alertas. */
  async alertas(usuario: UsuarioAutenticado | undefined): Promise<FilaAlerta[]> {
    autorizar(usuario, Modulos.INVENTARIO);
    return this.consulta.listarAlertas();
  }
}
