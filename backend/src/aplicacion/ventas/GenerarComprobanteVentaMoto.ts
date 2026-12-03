import { ErrorDominio } from '../../dominio/compartido/errores';
import { calcularTotales, EstadoComprobante, numeroInterno } from '../../dominio/comprobantes/Comprobante';
import { TipoTransaccion } from '../../dominio/comprobantes/TransaccionFacturable';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { leerIdTransaccion, PERFIL_GENERAL, rechazarSiNoEmitible } from '../comprobantes/EmisionInmediata';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

export interface ResultadoComprobanteVentaMoto {
  codigo: 'MSG-55';
  mensaje: string;
  comprobanteId: number;
  numeroInterno: string;
}

/**
 * ILA-0016 — Generar el comprobante de venta de moto (INT-016, MOD-04).
 * Crea el comprobante «Listo para emisión» (D3): sin serie ni número y sin enviar a SUNAT, que
 * se hace después con ILA-0022. La venta mantiene su estado hasta que SUNAT acepta; mientras
 * tanto ya cuenta como «con comprobante» y no se puede editar ni eliminar.
 */
export class GenerarComprobanteVentaMoto {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(entrada: { ventaId?: unknown }, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoComprobanteVentaMoto> {
    const usuario = autorizar(usuarioSesion, Modulos.VENTAS);
    const ventaId = leerIdTransaccion(entrada.ventaId);

    return this.uow.ejecutar(async (r) => {
      const t = await r.transacciones.bloquear(TipoTransaccion.VENTA_MOTO, ventaId);
      if (!t) throw new ErrorDominio('VAL-TRANSACCION', 'La venta no existe.', 'transaccion');
      const tipo = rechazarSiNoEmitible(t, PERFIL_GENERAL);
      const emisor = await r.comprobantes.emisor();
      const { id } = await r.comprobantes.guardar({
        tipo,
        serie: null,
        numero: null,
        estado: EstadoComprobante.LISTO,
        ...calcularTotales(t.total),
        emisorId: emisor.id,
        clienteId: t.cliente!.id,
        tipoTransaccion: t.tipo,
        transaccionId: t.id,
        detalle: t.items,
        usuarioId: usuario.id,
      });
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'GENERAR_COMPROBANTE_VENTA_MOTO',
        entidad: 'Tab_comprobante_oficial',
        entidadId: id,
        detalle: { ilacion: 'ILA-0016', venta: t.referencia, tipo },
      });
      return {
        codigo: 'MSG-55',
        mensaje: 'El comprobante de venta ha sido emitido y registrado exitosamente en el sistema.',
        comprobanteId: id,
        numeroInterno: numeroInterno(id),
      };
    });
  }
}
