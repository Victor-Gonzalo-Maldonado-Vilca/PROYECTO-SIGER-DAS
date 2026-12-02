import { ErrorAutorizacion, ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { EstadoVenta } from '../../dominio/ventas/VentaMoto';
import type { VentaParaEdicion } from '../../dominio/ventas/repositorios';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

const MSG_51 =
  'No es posible eliminar esta venta porque cuenta con un comprobante definitivo emitido. Esta operación está restringida para preservar la trazabilidad de la transacción comercial.';
const MSG_53 = 'La venta y la moto asociada han sido eliminadas exitosamente del sistema. Esta acción no puede revertirse.';

export interface ConfirmacionEliminarVenta {
  ventaId: number;
  nroVenta: string;
  advertencia: string;
}

/**
 * ILA-0015 — Eliminar registros de ventas de motos (INT-015, MOD-04).
 * Pasos 6 a 8 en `verificar` (MSG-51 o LBL-04) y 10 a 12 en `ejecutar` (DELETE atómico, MSG-53).
 * Solo el Gerente: la operación es irreversible, igual que la edición (CU-VEN-08).
 * Un comprobante vigente (LISTO, GENERADO o EMITIDO) impide borrar: el rechazado no cuenta.
 */
export class EliminarVentaMoto {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async verificar(ventaId: number, usuarioSesion: UsuarioAutenticado | undefined): Promise<ConfirmacionEliminarVenta> {
    exigirGerente(usuarioSesion);
    return this.uow.ejecutar(async (r) => {
      const venta = await cargarEliminable(r.ventasMoto.bloquearParaEdicion(ventaId));
      return {
        ventaId: venta.id,
        nroVenta: venta.nroVenta,
        // LBL-04 literal de la ilación
        advertencia: `¿Está seguro de que desea eliminar la venta N.° ${venta.nroVenta} (Moto: ${venta.marca} ${venta.modelo})? Esta acción eliminará también el registro de la moto asociada en Tab_moto. Esta operación no puede revertirse.`,
      };
    });
  }

  async ejecutar(ventaId: number, usuarioSesion: UsuarioAutenticado | undefined): Promise<{ codigo: 'MSG-53'; mensaje: string }> {
    const usuario = exigirGerente(usuarioSesion);
    return this.uow.ejecutar(async (r) => {
      const venta = await cargarEliminable(r.ventasMoto.bloquearParaEdicion(ventaId));
      await r.ventasMoto.eliminar(venta.id, venta.motoId);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ELIMINAR_VENTA_MOTO',
        entidad: 'Tab_venta_moto',
        entidadId: venta.id,
        detalle: { ilacion: 'ILA-0015', nroVenta: venta.nroVenta, moto: `${venta.marca} ${venta.modelo}` },
      });
      return { codigo: 'MSG-53', mensaje: MSG_53 };
    });
  }
}

function exigirGerente(usuarioSesion: UsuarioAutenticado | undefined): UsuarioAutenticado {
  const usuario = autorizar(usuarioSesion, Modulos.VENTAS);
  if (usuario.rol !== Rol.GERENTE) throw new ErrorAutorizacion('Solo el Gerente / Administrador puede eliminar ventas de motos.');
  return usuario;
}

async function cargarEliminable(lectura: Promise<VentaParaEdicion | null>): Promise<VentaParaEdicion> {
  const venta = await lectura;
  if (!venta) throw new ErrorDominio('NO-ENCONTRADO', 'La venta de moto no existe.');
  if (venta.tieneComprobante || venta.estado === EstadoVenta.COMPROBANTE_EMITIDO) throw new ErrorConflicto('MSG-51', MSG_51);
  return venta;
}
