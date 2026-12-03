import { ErrorAutorizacion, ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import type { NotificacionStock } from '../../dominio/inventario/AlertasStock';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import {
  subtotalLinea,
  totalVenta,
  validarLineasVenta,
  type DetalleVentaRepuesto,
} from '../../dominio/ventas/VentaRepuesto';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';
import { evaluarAlertaStock } from './EvaluarAlertaStock';

export interface ResultadoVentaRepuesto {
  ventaId: number;
  nroVenta: string;
  total: number;
  mensaje: string;
  /** MSG-136 por cada producto que llegó a su stock mínimo. */
  notificaciones: NotificacionStock[];
}

/**
 * Venta de repuestos (D4 de Docs/integrante-3.md): salida a cliente con precio.
 * Descuenta el stock, deja el kardex y guarda la venta en la MISMA transacción
 * (RN-INV-05, RNF-0008); si una línea no alcanza, no queda ningún cambio.
 * La venta nace CONFIRMADA y MOD-08 la liquida con su comprobante.
 */
export class RegistrarVentaRepuesto {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoVentaRepuesto> {
    const usuario = autorizar(usuarioSesion, Modulos.INVENTARIO);
    if (usuario.rol !== Rol.GERENTE && usuario.rol !== Rol.VENDEDOR) {
      throw new ErrorAutorizacion('Su perfil no puede registrar ventas de repuestos.');
    }
    const { clienteId, lineas } = validarLineasVenta(entrada);

    return this.uow.ejecutar(async (r) => {
      const cliente = await r.inventario.obtenerDestinatario('CLIENTE', clienteId);
      if (!cliente) throw new ErrorDominio('VAL-VENTA-REPUESTO', 'El cliente no existe o está inactivo.', 'clienteId');

      const detalle: DetalleVentaRepuesto[] = [];
      const notificaciones: NotificacionStock[] = [];
      // Orden por id: dos ventas simultáneas con los mismos productos bloquean en el mismo orden.
      for (const linea of [...lineas].sort((a, b) => a.productoId - b.productoId)) {
        const producto = await r.inventario.bloquearProducto(linea.productoId);
        if (!producto) throw new ErrorDominio('MSG-166', 'El producto seleccionado no existe.', 'items');
        if (!(producto.precioVenta > 0)) {
          throw new ErrorDominio('VAL-VENTA-REPUESTO', `El producto ${producto.nombre} no tiene precio de venta.`, 'items');
        }
        if (linea.cantidad > producto.stockActual) {
          throw new ErrorConflicto(
            'MSG-168',
            `No es posible registrar la salida: el stock disponible es insuficiente para la cantidad solicitada (disponible: ${producto.stockActual}).`,
            'items',
          );
        }
        const stock = producto.stockActual - linea.cantidad;
        await r.inventario.fijarStock(producto.id, stock);
        await r.inventario.registrarMovimiento({
          productoId: producto.id,
          tipo: 'SALIDA',
          cantidad: linea.cantidad,
          stockResultante: stock,
          destino: { tipo: 'CLIENTE', id: clienteId, nombre: cliente },
          observacion: 'Venta de repuestos',
          usuarioId: usuario.id,
        });
        const aviso = await evaluarAlertaStock(r.inventario, producto, stock);
        if (aviso) notificaciones.push(aviso);
        detalle.push({
          productoId: producto.id,
          descripcion: producto.nombre,
          cantidad: linea.cantidad,
          precioUnitario: producto.precioVenta,
          subtotal: subtotalLinea(producto.precioVenta, linea.cantidad),
        });
      }

      const total = totalVenta(detalle);
      const venta = await r.ventasRepuesto.registrar({ clienteId, usuarioId: usuario.id, total, detalle });
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'REGISTRAR_VENTA_REPUESTO',
        entidad: 'Tab_venta_repuesto',
        entidadId: venta.id,
        detalle: { nroVenta: venta.nroVenta, total, lineas: detalle.length },
      });
      return {
        ventaId: venta.id,
        nroVenta: venta.nroVenta,
        total,
        mensaje: `Venta ${venta.nroVenta} registrada correctamente por S/ ${total.toFixed(2)}.`,
        notificaciones,
      };
    });
  }
}
