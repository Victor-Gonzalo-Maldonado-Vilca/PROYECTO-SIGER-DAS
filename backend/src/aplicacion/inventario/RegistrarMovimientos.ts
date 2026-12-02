import { ErrorAutorizacion, ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import {
  admiteProductos,
  calcularSemaforo,
  validarCantidad,
  validarObservacion,
  validarProductoNuevo,
  type NivelSemaforo,
  type TipoDestino,
} from '../../dominio/inventario/Inventario';
import type { NotificacionStock } from '../../dominio/inventario/AlertasStock';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';
import { evaluarAlertaStock } from './EvaluarAlertaStock';

export interface ResultadoMovimiento {
  codigo: 'MSG-165' | 'MSG-169';
  mensaje: string;
  productoId: number;
  codigoProducto: string;
  stockActual: number;
  semaforo: NivelSemaforo;
  /** MSG-170: la salida dejó el stock en el mínimo o por debajo (CU-INV-05, flujo 9.a). */
  alerta?: { codigo: 'MSG-170'; mensaje: string };
  /** MSG-136 al generarse una alerta o MSG-174 al resolverse (ILA-0050 y ILA-0052). */
  notificacion?: NotificacionStock | null;
}

/**
 * EDU-0013 — Gestión de Productos (MOD-03). Clase de control: GestorInventario.
 * RN-INV-05: todo ingreso o retiro físico se respalda con un movimiento en el kardex,
 * en la MISMA transacción que la actualización del stock.
 * RNF-0008 / RN-INV-07: el producto se bloquea (FOR UPDATE) antes de leer el saldo,
 * así dos salidas simultáneas no pueden dejar el stock en negativo.
 */
export class RegistrarMovimientos {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  /**
   * CU-INV-04 — Registrar entrada de producto. Solo el administrador (ACT-0001).
   *  - Producto existente: SEL-27 (productoId) + INP-93 (cantidad) + INP-94 (referencia).
   *  - Flujo 3.a, producto nuevo (CHK-02): INSERT del producto, de su umbral (INP-74)
   *    y del movimiento inicial, todo en una transacción.
   */
  async entrada(entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoMovimiento> {
    const usuario = autorizar(usuarioSesion, Modulos.INVENTARIO);
    if (usuario.rol !== Rol.GERENTE) {
      throw new ErrorAutorizacion('Solo el administrador (gerente) puede registrar entradas al almacén.');
    }
    const esNuevo = entrada.esNuevo === true || entrada.esNuevo === 'true';
    const nuevo = esNuevo ? validarProductoNuevo(entrada) : null;
    const productoIdElegido = Number(entrada.productoId);
    if (!esNuevo && (!Number.isInteger(productoIdElegido) || productoIdElegido <= 0)) {
      throw new ErrorDominio('MSG-166', 'Seleccione el producto.', 'productoId');
    }
    const cantidad = validarCantidad(entrada.cantidad);
    const observacion = validarObservacion(entrada.observacion);

    return this.uow.ejecutar(async (r) => {
      let productoId = productoIdElegido;
      if (nuevo) {
        const categoria = await r.inventario.obtenerCategoria(nuevo.categoriaId);
        if (!categoria) throw new ErrorDominio('MSG-162', 'La categoría seleccionada no existe.', 'categoriaId');
        if (!admiteProductos(categoria.tipo)) {
          throw new ErrorDominio(
            'VAL-CATEGORIA',
            'Los productos de almacén deben pertenecer a una categoría de Repuestos o Accesorios.',
            'categoriaId',
          );
        }
        if (nuevo.codigoBarras && (await r.inventario.existeCodigoBarras(nuevo.codigoBarras))) {
          throw new ErrorConflicto(
            'CODIGO-DUPLICADO',
            'El código de barras/QR ya pertenece a otro producto (RN-INV-06).',
            'codigoBarras',
          );
        }
        productoId = (await r.inventario.registrarProducto(nuevo)).id;
        if (nuevo.stockMinimo !== null) await r.inventario.configurarUmbral(productoId, nuevo.stockMinimo);
      }

      const producto = await r.inventario.bloquearProducto(productoId);
      if (!producto) throw new ErrorDominio('MSG-166', 'El producto seleccionado no existe.', 'productoId');
      const stock = producto.stockActual + cantidad;

      await r.inventario.fijarStock(producto.id, stock);
      const movimientoId = await r.inventario.registrarMovimiento({
        productoId: producto.id,
        tipo: 'ENTRADA',
        cantidad,
        stockResultante: stock,
        observacion,
        usuarioId: usuario.id,
      });
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: nuevo ? 'REGISTRAR_PRODUCTO_Y_ENTRADA' : 'REGISTRAR_ENTRADA_PRODUCTO',
        entidad: 'Tab_movimiento_producto',
        entidadId: movimientoId,
        detalle: { casoDeUso: 'CU-INV-04', producto: producto.codigo, cantidad, stockResultante: stock },
      });

      const notificacion = await evaluarAlertaStock(r.inventario, producto, stock);
      return {
        codigo: 'MSG-165',
        mensaje: `Entrada registrada correctamente: ${producto.nombre} queda con ${stock} unidades.`,
        productoId: producto.id,
        codigoProducto: producto.codigo,
        stockActual: stock,
        semaforo: calcularSemaforo(stock, producto.umbral),
        notificacion,
      };
    });
  }

  /**
   * CU-INV-05 — Registrar salida de producto (Administrador o Vendedor).
   *  7.a  Producto (MSG-166) y destino/destinatario (MSG-167) obligatorios.
   *  8.a  Cantidad mayor que el stock -> MSG-168 (nunca stock negativo).
   *  9.a  Si el nuevo stock queda en el mínimo o debajo -> MSG-170 informativo
   *       (la salida igual se registra).
   */
  async salida(entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoMovimiento> {
    const usuario = autorizar(usuarioSesion, Modulos.INVENTARIO);
    if (usuario.rol !== Rol.GERENTE && usuario.rol !== Rol.VENDEDOR) {
      throw new ErrorAutorizacion('Su perfil no puede registrar salidas del almacén.');
    }
    const productoId = Number(entrada.productoId);
    if (!Number.isInteger(productoId) || productoId <= 0) {
      throw new ErrorDominio('MSG-166', 'Seleccione el producto.', 'productoId');
    }
    const destinoTipo = String(entrada.destinoTipo ?? '').toUpperCase() as TipoDestino;
    if (destinoTipo !== 'MECANICO' && destinoTipo !== 'CLIENTE') {
      throw new ErrorDominio('MSG-167', 'Seleccione el destino de la salida: Mecánico o Cliente.', 'destinoTipo');
    }
    const destinoId = Number(entrada.destinoId);
    if (!Number.isInteger(destinoId) || destinoId <= 0) {
      throw new ErrorDominio('MSG-167', 'Seleccione el destinatario de la salida.', 'destinoId');
    }
    const cantidad = validarCantidad(entrada.cantidad);
    const observacion = validarObservacion(entrada.observacion);

    return this.uow.ejecutar(async (r) => {
      const producto = await r.inventario.bloquearProducto(productoId);
      if (!producto) throw new ErrorDominio('MSG-166', 'El producto seleccionado no existe.', 'productoId');
      const destinatario = await r.inventario.obtenerDestinatario(destinoTipo, destinoId);
      if (!destinatario) {
        throw new ErrorDominio('MSG-167', 'El destinatario no existe o está inactivo.', 'destinoId');
      }
      if (cantidad > producto.stockActual) {
        throw new ErrorConflicto(
          'MSG-168',
          `No es posible registrar la salida: el stock disponible es insuficiente para la cantidad solicitada (disponible: ${producto.stockActual}).`,
          'cantidad',
        );
      }

      const stock = producto.stockActual - cantidad;
      await r.inventario.fijarStock(producto.id, stock);
      const movimientoId = await r.inventario.registrarMovimiento({
        productoId: producto.id,
        tipo: 'SALIDA',
        cantidad,
        stockResultante: stock,
        destino: { tipo: destinoTipo, id: destinoId, nombre: destinatario },
        observacion,
        usuarioId: usuario.id,
      });
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'REGISTRAR_SALIDA_PRODUCTO',
        entidad: 'Tab_movimiento_producto',
        entidadId: movimientoId,
        detalle: { casoDeUso: 'CU-INV-05', producto: producto.codigo, cantidad, destino: destinatario },
      });

      const semaforo = calcularSemaforo(stock, producto.umbral);
      const notificacion = await evaluarAlertaStock(r.inventario, producto, stock);
      return {
        codigo: 'MSG-169',
        mensaje: `Salida registrada correctamente: ${cantidad} u. de ${producto.nombre} para ${destinatario}.`,
        productoId: producto.id,
        codigoProducto: producto.codigo,
        stockActual: stock,
        semaforo,
        notificacion,
        alerta:
          semaforo === 'ROJO'
            ? {
                codigo: 'MSG-170',
                mensaje: `El producto ${producto.nombre} quedó en ${stock} unidades: alcanzó su stock mínimo (${producto.umbral}).`,
              }
            : undefined,
      };
    });
  }
}
