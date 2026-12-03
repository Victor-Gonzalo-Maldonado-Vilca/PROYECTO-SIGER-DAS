import type { UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { EmisionInmediata, PERFIL_BOLETA, type ResultadoEmision } from './EmisionInmediata';
import type { ProcesarPendientesSunat } from './ProcesarPendientesSunat';

export { leerTipoTransaccion, type ResultadoEmision } from './EmisionInmediata';

/**
 * ILA-0018 — Emitir boleta de venta para clientes personas naturales (EDU-0005, INT-018).
 * Clase de control: GestorComprobantes.generarComprobante() + emitir(); el flujo
 * compartido (registro local + outbox y primer envío a SUNAT) vive en EmisionInmediata.
 */
export class EmitirBoleta {
  private readonly emision: EmisionInmediata;

  constructor(uow: UnidadDeTrabajo, procesador: ProcesarPendientesSunat) {
    this.emision = new EmisionInmediata(uow, procesador);
  }

  ejecutar(
    entrada: { tipoTransaccion?: unknown; transaccionId?: unknown },
    usuario: UsuarioAutenticado | undefined,
  ): Promise<ResultadoEmision> {
    return this.emision.emitir(entrada, usuario, PERFIL_BOLETA);
  }
}
