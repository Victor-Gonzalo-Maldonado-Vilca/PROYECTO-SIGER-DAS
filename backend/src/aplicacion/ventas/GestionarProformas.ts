import { ErrorAutorizacion, ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import { EstadoOrden } from '../../dominio/ordenes/OrdenServicio';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import {
  EstadoProforma,
  esEditable,
  esEliminable,
  leerEstadoProforma,
  subtotalPartida,
  totalizar,
  validarPartidas,
  type PartidaProforma,
  type PartidaSolicitada,
} from '../../dominio/ventas/Proforma';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

/** Órdenes a las que se puede presupuestar (SEL-04 de ILA-0083). */
const ORDENES_PRESUPUESTABLES = [EstadoOrden.RECEPCIONADO, EstadoOrden.EN_PROCESO];

export interface ResultadoProforma {
  codigo: 'LBL-01';
  mensaje: string;
  id: number;
  nroProforma: string;
  estado: EstadoProforma;
  /** LBL-10 desglosado (precios con IGV incluido). */
  subtotal: number;
  igv: number;
  total: number;
  version?: number;
  /** Si la aprobación pasó la orden a Por Entregar (RN-VEN-05). */
  ordenPorEntregar?: string;
}

const MSG_FACTURADA = 'No se puede modificar la proforma: cuenta con un comprobante electrónico emitido ante SUNAT.';

/**
 * EDU-0021 Gestión de Proformas (MOD-04).
 *  - ILA-0083 / CU-VEN-01 registrar  (Vendedor o Gerente)
 *  - ILA-0085 / CU-VEN-03 actualizar (Vendedor o Gerente)
 *  - ILA-0086 / CU-VEN-04 eliminar   (solo Gerente)
 * RN-VEN-02: la proforma no toca el stock; los repuestos usados se descuentan en ILA-0005.
 */
export class GestionarProformas {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  private actor(usuarioSesion: UsuarioAutenticado | undefined): UsuarioAutenticado {
    const usuario = autorizar(usuarioSesion, Modulos.VENTAS);
    if (usuario.rol !== Rol.GERENTE && usuario.rol !== Rol.VENDEDOR) {
      throw new ErrorAutorizacion('Su perfil no puede gestionar proformas.');
    }
    return usuario;
  }

  /** Precio vigente de cada repuesto (o el ajustado, INP-24) y subtotales. */
  private async armarPartidas(r: RepositoriosTransaccionales, solicitadas: PartidaSolicitada[]): Promise<PartidaProforma[]> {
    const ids = solicitadas.flatMap((p) => (p.productoId ? [p.productoId] : []));
    const productos = new Map((await r.proformas.productos(ids)).map((p) => [p.id, p]));
    return solicitadas.map((p, i) => {
      if (p.tipo === 'SERVICIO') {
        const costo = p.costoUnitario!;
        return {
          tipo: 'SERVICIO',
          productoId: null,
          codigo: null,
          descripcion: p.descripcion!,
          cantidad: p.cantidad,
          costoUnitario: costo,
          subtotal: subtotalPartida(p.cantidad, costo),
        };
      }
      const producto = productos.get(p.productoId!);
      if (!producto) {
        throw new ErrorDominio('MSG-13', 'El repuesto seleccionado no existe o no es un repuesto/accesorio.', `item-${i}`);
      }
      const costo = p.costoUnitario ?? producto.precioVenta;
      return {
        tipo: 'REPUESTO',
        productoId: producto.id,
        codigo: producto.codigo,
        descripcion: producto.nombre,
        cantidad: p.cantidad,
        costoUnitario: costo,
        subtotal: subtotalPartida(p.cantidad, costo),
      };
    });
  }

  /** ILA-0083 / CU-VEN-01 (BTN-01 Guardar). La proforma nace Pendiente. */
  async registrar(entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoProforma> {
    const usuario = this.actor(usuarioSesion);
    const solicitadas = validarPartidas(entrada.items);
    const ordenId = entrada.ordenId == null || entrada.ordenId === '' ? null : Number(entrada.ordenId);
    const clienteElegido = entrada.clienteId == null || entrada.clienteId === '' ? null : Number(entrada.clienteId);
    if (ordenId === null && clienteElegido === null) {
      throw new ErrorDominio('MSG-13', 'Seleccione la orden de servicio o el cliente de la proforma.', 'ordenId');
    }
    if ((ordenId !== null && !(ordenId > 0)) || (clienteElegido !== null && !(clienteElegido > 0))) {
      throw new ErrorDominio('MSG-13', 'Orden o cliente no válido.', 'ordenId');
    }

    return this.uow.ejecutar(async (r) => {
      let clienteId: number;
      if (ordenId !== null) {
        // Bloquea la orden: dos proformas simultáneas para la misma orden se ordenan.
        const orden = await r.ordenes.bloquearParaEdicion(ordenId);
        if (!orden) throw new ErrorDominio('MSG-13', 'La orden de servicio no existe.', 'ordenId'); // flujo 3.a
        if (!ORDENES_PRESUPUESTABLES.includes(orden.estado)) {
          throw new ErrorDominio(
            'MSG-13',
            `Solo se presupuestan órdenes Recepcionado o En Proceso (la orden ${orden.nroOrden} no lo está).`,
            'ordenId',
          );
        }
        const activa = await r.proformas.activaDeOrden(orden.id);
        if (activa) {
          throw new ErrorConflicto(
            'PROFORMA-ACTIVA',
            `La orden ${orden.nroOrden} ya tiene la proforma ${activa} pendiente o aprobada.`,
            'ordenId',
          );
        }
        clienteId = orden.clienteId;
      } else {
        const cliente = await r.clientes.bloquear(clienteElegido!);
        if (!cliente || cliente.estado !== 'ACTIVO') {
          // Flujo 3.a: dar de alta al cliente en MOD-05.
          throw new ErrorDominio('MSG-13', 'El cliente no existe o está inactivo. Regístrelo en Clientes.', 'clienteId');
        }
        clienteId = cliente.id;
      }

      const partidas = await this.armarPartidas(r, solicitadas);
      const totales = totalizar(partidas);
      const { id, nroProforma } = await r.proformas.registrar({ clienteId, ordenId, total: totales.total, usuarioId: usuario.id });
      await r.proformas.guardarPartidas(id, partidas);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'REGISTRAR_PROFORMA',
        entidad: 'Tab_proforma',
        entidadId: id,
        detalle: { casoDeUso: 'CU-VEN-01', ilacion: 'ILA-0083', nroProforma, ordenId, total: totales.total },
      });

      return {
        codigo: 'LBL-01',
        mensaje: `Proforma ${nroProforma} registrada correctamente`,
        id,
        nroProforma,
        estado: EstadoProforma.PENDIENTE,
        ...totales,
      };
    });
  }

  /**
   * ILA-0085 / CU-VEN-03 (BTN-01 Guardar). Solo Pendiente y sin comprobante (MSG-16).
   * Aprobada: habilita la facturación y pasa la orden a Por Entregar (RN-VEN-05).
   * Rechazada: la orden se queda como está (flujo 4.a).
   */
  async actualizar(
    id: number,
    entrada: Record<string, unknown>,
    usuarioSesion: UsuarioAutenticado | undefined,
  ): Promise<ResultadoProforma> {
    const usuario = this.actor(usuarioSesion);
    const solicitadas = validarPartidas(entrada.items);
    const estado = leerEstadoProforma(entrada.estado);
    const versionVista = Number(entrada.version);
    if (!Number.isInteger(versionVista)) {
      throw new ErrorDominio('MSG-15', 'Falta la versión de la proforma. Recargue el formulario.');
    }

    return this.uow.ejecutar(async (r) => {
      const proforma = await r.proformas.bloquear(id);
      if (!proforma) throw new ErrorDominio('NO-ENCONTRADO', 'La proforma no existe.');
      if (proforma.facturada) throw new ErrorDominio('MSG-16', MSG_FACTURADA);
      if (!esEditable(proforma.estado)) {
        throw new ErrorDominio(
          'MSG-15',
          `La proforma ${proforma.nroProforma} ya fue ${proforma.estado === EstadoProforma.APROBADA ? 'aprobada' : 'rechazada'}: solo las proformas Pendiente se actualizan.`,
        );
      }
      if (proforma.version !== versionVista) {
        throw new ErrorConflicto(
          'PROFORMA-MODIFICADA',
          `Otro usuario modificó la proforma ${proforma.nroProforma} mientras usted la editaba. Recargue para ver los cambios.`,
        );
      }

      const partidas = await this.armarPartidas(r, solicitadas);
      const totales = totalizar(partidas);

      // Paso 7: la aprobación avanza la orden vinculada a Por Entregar.
      let ordenPorEntregar: string | undefined;
      if (estado === EstadoProforma.APROBADA && proforma.ordenId !== null) {
        const orden = await r.ordenes.bloquearParaEdicion(proforma.ordenId);
        if (!orden) throw new ErrorDominio('MSG-15', 'La orden de servicio de la proforma ya no existe.');
        if (ORDENES_PRESUPUESTABLES.includes(orden.estado)) {
          await r.ordenes.cambiarEstado(orden.id, EstadoOrden.POR_ENTREGAR);
          await r.historialOrden.registrar({
            ordenId: orden.id,
            anterior: orden.estado,
            nuevo: EstadoOrden.POR_ENTREGAR,
            usuarioId: usuario.id,
          });
          ordenPorEntregar = orden.nroOrden;
        } else if (orden.estado !== EstadoOrden.POR_ENTREGAR) {
          throw new ErrorDominio(
            'MSG-15',
            `No se puede aprobar: la orden ${orden.nroOrden} ya no está en curso (estado ${orden.estado}).`,
            'estado',
          );
        }
      }

      await r.proformas.reemplazarPartidas(proforma.id, partidas);
      const version = await r.proformas.actualizar(proforma.id, { estado, total: totales.total, usuarioId: usuario.id });
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ACTUALIZAR_PROFORMA',
        entidad: 'Tab_proforma',
        entidadId: proforma.id,
        detalle: {
          casoDeUso: 'CU-VEN-03',
          ilacion: 'ILA-0085',
          nroProforma: proforma.nroProforma,
          estadoNuevo: estado,
          total: totales.total,
          ordenPorEntregar,
        },
      });

      return {
        codigo: 'LBL-01',
        mensaje: `Proforma ${proforma.nroProforma} actualizada correctamente${
          ordenPorEntregar ? `. La orden ${ordenPorEntregar} pasó a Por entregar` : ''
        }`,
        id: proforma.id,
        nroProforma: proforma.nroProforma,
        estado,
        ...totales,
        version,
        ordenPorEntregar,
      };
    });
  }

  /** ILA-0086 / CU-VEN-04 (BTN-04 + confirmación LBL-04). Solo el Gerente. */
  async eliminar(id: number, usuarioSesion: UsuarioAutenticado | undefined) {
    const usuario = this.actor(usuarioSesion);
    if (usuario.rol !== Rol.GERENTE) {
      throw new ErrorAutorizacion('Solo el administrador (gerente) puede eliminar proformas.');
    }

    return this.uow.ejecutar(async (r) => {
      const proforma = await r.proformas.bloquear(id);
      if (!proforma) throw new ErrorDominio('NO-ENCONTRADO', 'La proforma no existe.');
      if (proforma.facturada) {
        throw new ErrorDominio('MSG-16', 'No se puede eliminar la proforma: cuenta con un comprobante electrónico emitido.');
      }
      if (!esEliminable(proforma.estado)) {
        throw new ErrorDominio('MSG-16', 'Las proformas aprobadas no admiten borrado físico directo (RN-VEN-06).');
      }
      await r.proformas.eliminar(proforma.id);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ELIMINAR_PROFORMA',
        entidad: 'Tab_proforma',
        entidadId: proforma.id,
        detalle: { casoDeUso: 'CU-VEN-04', ilacion: 'ILA-0086', nroProforma: proforma.nroProforma, estado: proforma.estado },
      });
      return { codigo: 'LBL-01' as const, mensaje: `Proforma ${proforma.nroProforma} eliminada correctamente` };
    });
  }
}
