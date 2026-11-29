import { ErrorAutorizacion, ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import type { NivelSemaforo } from '../../dominio/inventario/Inventario';
import { EstadoOrden } from '../../dominio/ordenes/OrdenServicio';
import { aCentimos, admiteRepuestos, validarCambiosRepuestos } from '../../dominio/ordenes/RepuestosOrden';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { descontarStock, restituirStock } from '../inventario/DescontarStock';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

export interface CambioAplicado {
  productoId: number;
  codigo: string;
  nombre: string;
  cantidadPrevia: number;
  cantidad: number;
  /** ΔStock = nueva − previa: > 0 se descontó del almacén, < 0 se devolvió. */
  delta: number;
  retirado: boolean;
  stockActual: number;
  semaforo: NivelSemaforo;
}

export interface ResultadoModificacion {
  codigo: 'LBL-01';
  mensaje: string;
  nroOrden: string;
  estado: EstadoOrden;
  cambios: CambioAplicado[];
  /** Total de repuestos de la orden después de los cambios. */
  total: number;
  alertas: Array<{ codigo: 'MSG-170'; mensaje: string }>;
}

/**
 * ILA-0006 / CU-TAL-06 — Modificar repuestos asignados (EDU-0002, INT-006).
 * Actores: Administrador/Recepcionista (GERENTE) y Mecánico.
 *
 *  2.   Orden Recepcionado o En Proceso (flujo 2.a, RN-TAL-13) y con repuestos
 *       en tab_DOR (flujo 2.b).
 *  5.   ΔStock = nueva cantidad − cantidad previa, por cada repuesto cambiado.
 *  6.   ΔStock > 0: incluye CU-TAL-09 (descuento atómico; flujo 6.a si no alcanza).
 *  7.   ΔStock < 0: devuelve la diferencia al almacén (RN-TAL-12) con una ENTRADA
 *       en el kardex vinculada a la orden.
 *  8.   UPDATE del renglón en tab_DOR, o DELETE si la cantidad es 0 (BTN-12).
 * Todo en UNA transacción ACID: si un incremento no tiene stock, no se aplica
 * ningún cambio.
 *
 * Bloqueo optimista: cada cambio trae la cantidad que el actor vio. Si en la BD
 * ya es otra (otro usuario la modificó), se pide recargar antes de calcular ΔStock.
 */
export class ModificarRepuestosOrden {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(
    ordenId: number,
    entrada: Record<string, unknown>,
    usuarioSesion: UsuarioAutenticado | undefined,
  ): Promise<ResultadoModificacion> {
    const usuario = autorizar(usuarioSesion, Modulos.ORDENES_SERVICIO);
    if (usuario.rol !== Rol.GERENTE && usuario.rol !== Rol.MECANICO) {
      throw new ErrorAutorizacion('Su perfil no puede modificar los repuestos de las órdenes de servicio.');
    }
    const cambios = validarCambiosRepuestos(entrada.cambios);

    return this.uow.ejecutar(async (r) => {
      const orden = await r.ordenes.bloquearParaEdicion(ordenId);
      if (!orden) throw new ErrorDominio('NO-ENCONTRADO', 'La orden de servicio no existe.');
      if (!admiteRepuestos(orden.estado)) {
        throw new ErrorDominio(
          'ORDEN-NO-ADMITE-REPUESTOS',
          orden.estado === EstadoOrden.ENTREGADO || orden.estado === EstadoOrden.CANCELADO
            ? 'No se pueden modificar repuestos de una orden ya entregada/cancelada.'
            : `No se pueden modificar los repuestos de la orden ${orden.nroOrden}: solo las órdenes Recepcionado o En Proceso admiten cambios.`,
        );
      }

      const detalle = await r.repuestosOrden.bloquearDetalle(orden.id);
      if (detalle.length === 0) {
        throw new ErrorDominio('ORDEN-SIN-REPUESTOS', 'La orden seleccionada no tiene repuestos registrados.');
      }
      const actual = new Map(detalle.map((d) => [d.productoId, d]));

      // Verificación previa de todos los cambios (bloqueo optimista) antes de tocar el stock.
      for (const c of cambios) {
        const fila = actual.get(c.productoId);
        if (!fila || fila.cantidad !== c.cantidadPrevia) {
          throw new ErrorConflicto(
            'REPUESTOS-MODIFICADOS',
            `Otro usuario modificó los repuestos de la orden ${orden.nroOrden} mientras usted los editaba. Recargue para ver los cambios.`,
          );
        }
      }

      // Productos en orden de id: mismo orden de bloqueo que ImputarRepuestosOrden.
      const porProducto = [...cambios].sort((a, b) => a.productoId - b.productoId);
      const aplicados = new Map<number, CambioAplicado>();
      for (const c of porProducto) {
        const delta = c.cantidad - c.cantidadPrevia;
        if (delta === 0) continue;
        const solicitud = {
          productoId: c.productoId,
          cantidad: Math.abs(delta),
          usuarioId: usuario.id,
          orden: { id: orden.id, nroOrden: orden.nroOrden },
        };
        const mov = delta > 0 ? await descontarStock(r.inventario, solicitud) : await restituirStock(r.inventario, solicitud);

        if (c.cantidad === 0) await r.repuestosOrden.eliminar(orden.id, c.productoId);
        else await r.repuestosOrden.actualizarCantidad(orden.id, c.productoId, c.cantidad);
        actual.set(c.productoId, { ...actual.get(c.productoId)!, cantidad: c.cantidad });

        aplicados.set(c.productoId, {
          productoId: c.productoId,
          codigo: mov.codigo,
          nombre: mov.nombre,
          cantidadPrevia: c.cantidadPrevia,
          cantidad: c.cantidad,
          delta,
          retirado: c.cantidad === 0,
          stockActual: mov.stockActual,
          semaforo: mov.semaforo,
        });
      }

      const resultado = cambios.flatMap((c) => aplicados.get(c.productoId) ?? []);
      if (resultado.length === 0) {
        throw new ErrorDominio('VAL-REPUESTOS', 'No hay cambios en los repuestos de la orden.', 'cambios');
      }
      const total = aCentimos([...actual.values()].reduce((s, d) => s + d.cantidad * d.precioUnitario, 0));

      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'MODIFICAR_REPUESTOS_ORDEN',
        entidad: 'Tab_orden_servicio',
        entidadId: orden.id,
        detalle: {
          casoDeUso: 'CU-TAL-06',
          ilacion: 'ILA-0006',
          cambios: resultado.map((c) => ({ producto: c.codigo, previa: c.cantidadPrevia, nueva: c.cantidad, delta: c.delta })),
          total,
        },
      });

      return {
        codigo: 'LBL-01',
        mensaje: `Repuestos de la orden ${orden.nroOrden} actualizados`,
        nroOrden: orden.nroOrden,
        estado: orden.estado,
        cambios: resultado,
        total,
        alertas: resultado
          .filter((c) => c.delta > 0 && c.semaforo === 'ROJO')
          .map((c) => ({
            codigo: 'MSG-170' as const,
            mensaje: `El producto ${c.nombre} quedó en ${c.stockActual} unidades: alcanzó su stock mínimo.`,
          })),
      };
    });
  }
}
