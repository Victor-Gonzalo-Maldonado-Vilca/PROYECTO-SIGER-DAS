import { ErrorAutorizacion, ErrorDominio } from '../../dominio/compartido/errores';
import type { NivelSemaforo } from '../../dominio/inventario/Inventario';
import { EstadoOrden } from '../../dominio/ordenes/OrdenServicio';
import { aCentimos, admiteRepuestos, validarItemsImputacion } from '../../dominio/ordenes/RepuestosOrden';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { descontarStock } from '../inventario/DescontarStock';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

export interface ItemImputado {
  productoId: number;
  codigo: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  /** Cantidad total del repuesto en la orden después de guardar. */
  cantidadEnOrden: number;
  stockActual: number;
  semaforo: NivelSemaforo;
}

export interface ResultadoImputacion {
  codigo: 'LBL-01';
  mensaje: string;
  nroOrden: string;
  /** LBL-03 */
  estado: EstadoOrden;
  items: ItemImputado[];
  total: number;
  /** MSG-170: repuestos que quedaron en su stock mínimo o debajo (informativo). */
  alertas: Array<{ codigo: 'MSG-170'; mensaje: string }>;
}

/**
 * ILA-0005 / CU-TAL-05 — Imputar repuestos a la orden (EDU-0002, INT-005).
 * Clase de control: GestorOrdenServicio (asignación de repuestos).
 * Actores: Administrador/Recepcionista (ACT-0001 -> GERENTE) y Mecánico (ACT-0003).
 *
 *  2.   La orden debe estar Recepcionado o En Proceso (RN-TAL-10; flujo 2.a).
 *  5.   Cantidad entera positiva y sin repuestos repetidos en la grilla (flujo 5.a).
 *  6.   Incluye CU-TAL-09 por cada repuesto: bloqueo, verificación y descuento.
 *  9.   INSERT en tab_DOR (si el repuesto ya estaba en la orden, suma la cantidad)
 *       y salida en el kardex vinculada a la orden.
 * Todo en UNA transacción ACID (RN-TAL-11, RN-TAL-19): si un solo repuesto no
 * tiene stock, no se guarda ninguno (flujo 6.a).
 *
 * La grilla TBL-02 es temporal: el stock se descuenta al presionar BTN-13
 * (Guardar repuestos), no al agregar cada fila con BTN-11. Así, si el actor
 * cancela (flujo 8.a), no hay nada que restituir. Ver observaciones del README.
 */
export class ImputarRepuestosOrden {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(
    ordenId: number,
    entrada: Record<string, unknown>,
    usuarioSesion: UsuarioAutenticado | undefined,
  ): Promise<ResultadoImputacion> {
    const usuario = autorizar(usuarioSesion, Modulos.ORDENES_SERVICIO);
    if (usuario.rol !== Rol.GERENTE && usuario.rol !== Rol.MECANICO) {
      throw new ErrorAutorizacion('Su perfil no puede asignar repuestos a las órdenes de servicio.');
    }
    const items = validarItemsImputacion(entrada.items);

    return this.uow.ejecutar(async (r) => {
      // Bloquea la orden: no puede cambiar de estado mientras se le asignan repuestos.
      const orden = await r.ordenes.bloquearParaEdicion(ordenId);
      if (!orden) throw new ErrorDominio('NO-ENCONTRADO', 'La orden de servicio no existe.');
      if (!admiteRepuestos(orden.estado)) {
        throw new ErrorDominio(
          'ORDEN-NO-ADMITE-REPUESTOS',
          `No se pueden cargar repuestos a la orden ${orden.nroOrden}: solo las órdenes Recepcionado o En Proceso admiten repuestos.`,
        );
      }

      // Los productos se bloquean siempre en el mismo orden (por id) para que dos
      // imputaciones simultáneas con los mismos repuestos no se bloqueen mutuamente.
      const porProducto = [...items].sort((a, b) => a.productoId - b.productoId);
      const imputados = new Map<number, ItemImputado>();
      for (const item of porProducto) {
        const descuento = await descontarStock(r.inventario, {
          productoId: item.productoId,
          cantidad: item.cantidad,
          usuarioId: usuario.id,
          orden: { id: orden.id, nroOrden: orden.nroOrden },
        });
        const detalle = await r.repuestosOrden.imputar({
          ordenId: orden.id,
          productoId: item.productoId,
          cantidad: item.cantidad,
          precioUnitario: descuento.precioVenta,
          usuarioId: usuario.id,
        });
        imputados.set(item.productoId, {
          productoId: item.productoId,
          codigo: descuento.codigo,
          nombre: descuento.nombre,
          cantidad: item.cantidad,
          precioUnitario: detalle.precioUnitario,
          subtotal: aCentimos(item.cantidad * detalle.precioUnitario),
          cantidadEnOrden: detalle.cantidadTotal,
          stockActual: descuento.stockActual,
          semaforo: descuento.semaforo,
        });
      }

      // Respuesta en el orden de la grilla del usuario.
      const resultado = items.map((i) => imputados.get(i.productoId)!);
      const total = aCentimos(resultado.reduce((s, i) => s + i.subtotal, 0));

      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'IMPUTAR_REPUESTOS_ORDEN',
        entidad: 'Tab_orden_servicio',
        entidadId: orden.id,
        detalle: {
          casoDeUso: 'CU-TAL-05',
          ilacion: 'ILA-0005',
          items: resultado.map((i) => ({ producto: i.codigo, cantidad: i.cantidad, precioUnitario: i.precioUnitario })),
          total,
        },
      });

      return {
        codigo: 'LBL-01',
        mensaje: `Repuestos registrados en la orden ${orden.nroOrden}`,
        nroOrden: orden.nroOrden,
        estado: orden.estado,
        items: resultado,
        total,
        alertas: resultado
          .filter((i) => i.semaforo === 'ROJO')
          .map((i) => ({
            codigo: 'MSG-170' as const,
            mensaje: `El producto ${i.nombre} quedó en ${i.stockActual} unidades: alcanzó su stock mínimo.`,
          })),
      };
    });
  }
}
