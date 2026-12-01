import { ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import {
  calcularTotales,
  claveIdempotencia,
  EstadoPendiente,
  formatearNumero,
  serieDe,
  TipoComprobante,
} from '../../dominio/comprobantes/Comprobante';
import {
  motivoNoEmitibleComoBoleta,
  motivoNoEmitibleComoFactura,
  tipoSegunPersoneria,
  TipoTransaccion,
  type TransaccionFacturable,
} from '../../dominio/comprobantes/TransaccionFacturable';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';
import type { ProcesarPendientesSunat } from './ProcesarPendientesSunat';

export interface ResultadoEmision {
  codigo: 'MSG-62' | 'MSG-73' | 'MSG-61' | 'RECHAZO-SUNAT';
  mensaje: string;
  emitido: boolean;
  tipo: TipoComprobante;
  comprobanteId: number;
  numeroCompleto: string;
  estadoEnvio: EstadoPendiente;
}

export function leerTipoTransaccion(valor: unknown): TipoTransaccion {
  const tipos = Object.values(TipoTransaccion) as string[];
  if (typeof valor !== 'string' || !tipos.includes(valor)) {
    throw new ErrorDominio('VAL-TRANSACCION', 'Seleccione una transacción válida.', 'transaccion');
  }
  return valor as TipoTransaccion;
}

export function leerIdTransaccion(valor: unknown): number {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ErrorDominio('VAL-TRANSACCION', 'Seleccione una transacción válida.', 'transaccion');
  }
  return id;
}

/** Lo que distingue ILA-0018, ILA-0019 e ILA-0020: la regla de elegibilidad y los textos del catálogo. */
export interface PerfilEmision {
  ilacion: 'ILA-0018' | 'ILA-0019' | 'ILA-0020';
  accion: string;
  codigoValidacion: 'VAL-BOLETA' | 'VAL-FACTURA' | 'VAL-COMPROBANTE';
  /** «la boleta», «la factura» o «el comprobante». */
  sustantivo: string;
  /** Tipo a emitir, o el motivo por el que la transacción no se puede emitir. */
  evaluar(t: TransaccionFacturable): { tipo: TipoComprobante } | { motivo: string };
  /** MSG-62 literal de la ilación. */
  exito: string;
  /** MSG-61 literal de la ilación. */
  falloComunicacion(detalle: string): string;
}

export const PERFIL_BOLETA: PerfilEmision = {
  ilacion: 'ILA-0018',
  accion: 'GENERAR_BOLETA',
  codigoValidacion: 'VAL-BOLETA',
  sustantivo: 'la boleta',
  evaluar: (t) => {
    const motivo = motivoNoEmitibleComoBoleta(t);
    return motivo ? { motivo } : { tipo: TipoComprobante.BOLETA };
  },
  exito: 'La boleta de venta ha sido emitida y registrada exitosamente en la SUNAT.',
  falloComunicacion: (d) =>
    `Error de comunicación con la plataforma de la SUNAT: ${d}. El comprobante no fue emitido. Verifique la conectividad e intente nuevamente.`,
};

export const PERFIL_FACTURA: PerfilEmision = {
  ilacion: 'ILA-0019',
  accion: 'GENERAR_FACTURA',
  codigoValidacion: 'VAL-FACTURA',
  sustantivo: 'la factura',
  evaluar: (t) => {
    const motivo = motivoNoEmitibleComoFactura(t);
    return motivo ? { motivo } : { tipo: TipoComprobante.FACTURA };
  },
  exito: 'La factura ha sido emitida y registrada exitosamente en la SUNAT.',
  falloComunicacion: (d) =>
    `Error de comunicación con la plataforma de la SUNAT: ${d}. La factura no fue emitida. Verifique la conectividad e intente nuevamente.`,
};

export const PERFIL_GENERAL: PerfilEmision = {
  ilacion: 'ILA-0020',
  accion: 'GENERAR_COMPROBANTE',
  codigoValidacion: 'VAL-COMPROBANTE',
  sustantivo: 'el comprobante',
  evaluar: (t) => {
    const tipo = tipoSegunPersoneria(t);
    if (!tipo) {
      return { motivo: t.cliente ? 'el cliente no tiene DNI ni RUC registrado' : `la transacción ${t.referencia} no tiene cliente asociado` };
    }
    // Las demás reglas (comprobante existente, estado, monto) son las de cada tipo.
    const motivo = tipo === 'FACTURA' ? motivoNoEmitibleComoFactura(t) : motivoNoEmitibleComoBoleta(t);
    return motivo ? { motivo } : { tipo: tipo === 'FACTURA' ? TipoComprobante.FACTURA : TipoComprobante.BOLETA };
  },
  exito: 'El comprobante ha sido emitido y registrado exitosamente en la SUNAT.',
  falloComunicacion: (d) =>
    `Error de comunicación con la plataforma de la SUNAT: ${d}. El comprobante no fue emitido. Verifique la conectividad e intente nuevamente.`,
};

/** Rechaza con el error que corresponde a la regla incumplida. */
export function rechazarSiNoEmitible(
  t: TransaccionFacturable,
  perfil: PerfilEmision,
): TipoComprobante {
  const r = perfil.evaluar(t);
  if ('tipo' in r) return r.tipo;
  throw t.tieneComprobante
    ? new ErrorConflicto('COMPROBANTE-EXISTE', `No se puede emitir ${perfil.sustantivo}: ${r.motivo}.`, 'transaccion')
    : new ErrorDominio(perfil.codigoValidacion, `No se puede emitir ${perfil.sustantivo}: ${r.motivo}.`, 'transaccion');
}

/**
 * Flujo común de ILA-0018, ILA-0019 e ILA-0020 (propuesta PRO-03/PRO-04 del Hito 3):
 *  A. Transacción local: bloquea la transacción origen, valida, toma el correlativo de la
 *     serie, inserta el comprobante (GENERADO) y el pendiente (outbox), y COMMIT.
 *  B. Primer intento inmediato de envío con el mismo código del Job de Reintentos:
 *     aceptado -> MSG-62 y la transacción pasa a «comprobante emitido»;
 *     sin respuesta -> MSG-61: la transacción mantiene su estado y el job reintenta.
 */
export class EmisionInmediata {
  constructor(
    private readonly uow: UnidadDeTrabajo,
    private readonly procesador: ProcesarPendientesSunat,
  ) {}

  async emitir(
    entrada: { tipoTransaccion?: unknown; transaccionId?: unknown },
    usuarioSesion: UsuarioAutenticado | undefined,
    perfil: PerfilEmision,
  ): Promise<ResultadoEmision> {
    const usuario = autorizar(usuarioSesion, Modulos.COMPROBANTES);
    const tipoTransaccion = leerTipoTransaccion(entrada.tipoTransaccion);
    const transaccionId = leerIdTransaccion(entrada.transaccionId);

    const generado = await this.uow.ejecutar(async (r) => {
      const t = await r.transacciones.bloquear(tipoTransaccion, transaccionId);
      if (!t) throw new ErrorDominio('VAL-TRANSACCION', 'La transacción no existe.', 'transaccion');
      const tipo = rechazarSiNoEmitible(t, perfil);
      const serie = serieDe(tipo);

      const emisor = await r.comprobantes.emisor();
      const numero = await r.comprobantes.siguienteNumero(tipo, serie);
      const { id } = await r.comprobantes.guardar({
        tipo,
        serie,
        numero,
        ...calcularTotales(t.total),
        emisorId: emisor.id,
        clienteId: t.cliente!.id,
        tipoTransaccion: t.tipo,
        transaccionId: t.id,
        detalle: t.items,
        usuarioId: usuario.id,
      });
      await r.pendientes.crear(id, claveIdempotencia(emisor.ruc, tipo, serie, numero));
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: perfil.accion,
        entidad: 'Tab_comprobante_oficial',
        entidadId: id,
        detalle: { ilacion: perfil.ilacion, transaccion: t.referencia, numero: formatearNumero(serie, numero) },
      });
      return { tipo, comprobanteId: id, numeroCompleto: formatearNumero(serie, numero) };
    });

    return interpretarEnvio(await this.procesador.procesarSiguiente(generado.comprobanteId), generado, perfil);
  }
}

/** Traduce el resultado del primer intento de envío a MSG-62, MSG-61 o rechazo de SUNAT. */
export function interpretarEnvio(
  resultado: Awaited<ReturnType<ProcesarPendientesSunat['procesarSiguiente']>>,
  generado: { tipo: TipoComprobante; comprobanteId: number; numeroCompleto: string },
  perfil: Pick<PerfilEmision, 'sustantivo' | 'exito' | 'falloComunicacion'> & { codigoExito?: 'MSG-62' | 'MSG-73' },
): ResultadoEmision {
  const estadoEnvio = resultado?.estado ?? EstadoPendiente.EN_PROCESO;
  if (estadoEnvio === EstadoPendiente.CONFIRMADO) {
    return { codigo: perfil.codigoExito ?? 'MSG-62', mensaje: perfil.exito, emitido: true, estadoEnvio, ...generado };
  }
  if (estadoEnvio === EstadoPendiente.RECHAZADO) {
    return {
      codigo: 'RECHAZO-SUNAT',
      mensaje: `La SUNAT rechazó ${perfil.sustantivo}: ${resultado?.detalle ?? 'sin detalle'}`,
      emitido: false,
      estadoEnvio,
      ...generado,
    };
  }
  return {
    codigo: 'MSG-61',
    mensaje: perfil.falloComunicacion(resultado?.detalle ?? 'sin respuesta'),
    emitido: false,
    estadoEnvio,
    ...generado,
  };
}
