import type { UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { EmisionInmediata, PERFIL_FACTURA, type ResultadoEmision } from './EmisionInmediata';
import type { ProcesarPendientesSunat } from './ProcesarPendientesSunat';

/**
 * ILA-0019 — Emitir factura para clientes con personería jurídica (EDU-0005, INT-019).
 * Mismo flujo que la boleta (serie F001), con la regla «cliente con RUC registrado».
 */
export class EmitirFactura {
  private readonly emision: EmisionInmediata;

  constructor(uow: UnidadDeTrabajo, procesador: ProcesarPendientesSunat) {
    this.emision = new EmisionInmediata(uow, procesador);
  }

  ejecutar(
    entrada: { tipoTransaccion?: unknown; transaccionId?: unknown },
    usuario: UsuarioAutenticado | undefined,
  ): Promise<ResultadoEmision> {
    return this.emision.emitir(entrada, usuario, PERFIL_FACTURA);
  }
}
