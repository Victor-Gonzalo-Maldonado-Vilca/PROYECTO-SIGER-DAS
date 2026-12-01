import type { UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { EmisionInmediata, PERFIL_GENERAL, type ResultadoEmision } from './EmisionInmediata';
import type { ProcesarPendientesSunat } from './ProcesarPendientesSunat';

/**
 * ILA-0020 — Generar el comprobante al aceptar el presupuesto o realizar la compra (INT-020).
 * El tipo lo decide la personería del cliente: DNI → boleta, RUC → factura.
 */
export class GenerarComprobante {
  private readonly emision: EmisionInmediata;

  constructor(uow: UnidadDeTrabajo, procesador: ProcesarPendientesSunat) {
    this.emision = new EmisionInmediata(uow, procesador);
  }

  ejecutar(
    entrada: { tipoTransaccion?: unknown; transaccionId?: unknown },
    usuario: UsuarioAutenticado | undefined,
  ): Promise<ResultadoEmision> {
    return this.emision.emitir(entrada, usuario, PERFIL_GENERAL);
  }
}
