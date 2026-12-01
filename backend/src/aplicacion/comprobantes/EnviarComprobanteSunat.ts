import { ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import { claveIdempotencia, EstadoComprobante, formatearNumero, serieDe } from '../../dominio/comprobantes/Comprobante';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';
import { interpretarEnvio, type ResultadoEmision } from './EmisionInmediata';
import type { ProcesarPendientesSunat } from './ProcesarPendientesSunat';

const noListo = () => new ErrorConflicto('COMPROBANTE-NO-LISTO', 'El comprobante ya no está en estado «Listo para emisión».');

/**
 * ILA-0022 — Emitir comprobantes directamente a través de la plataforma de la SUNAT (INT-022).
 * BTN-34 Confirmar Envío: sobre un comprobante «Listo para emisión» toma el siguiente número de
 * la serie, crea el pendiente (outbox) y hace el primer intento con el procesador del job (D1).
 * El número se toma aquí y no al crear el comprobante, así eliminar un LISTO no deja huecos.
 * Si SUNAT no responde (MSG-61), el comprobante ya quedó numerado y el job lo reintenta.
 */
export class EnviarComprobanteSunat {
  constructor(
    private readonly uow: UnidadDeTrabajo,
    private readonly procesador: ProcesarPendientesSunat,
  ) {}

  async ejecutar(comprobanteId: number, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoEmision> {
    const usuario = autorizar(usuarioSesion, Modulos.COMPROBANTES);

    const generado = await this.uow.ejecutar(async (r) => {
      const c = await r.comprobantes.bloquearPorId(comprobanteId);
      if (!c) throw new ErrorDominio('NO-ENCONTRADO', 'El comprobante no existe.');
      if (c.estado !== EstadoComprobante.LISTO) throw noListo();
      const emisor = await r.comprobantes.emisor();
      const serie = serieDe(c.tipo);
      const numero = await r.comprobantes.siguienteNumero(c.tipo, serie);
      if (!(await r.comprobantes.asignarNumero(c.id, serie, numero, emisor.id))) throw noListo();
      await r.pendientes.crear(c.id, claveIdempotencia(emisor.ruc, c.tipo, serie, numero));
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ENVIAR_COMPROBANTE_SUNAT',
        entidad: 'Tab_comprobante_oficial',
        entidadId: c.id,
        detalle: { ilacion: 'ILA-0022', numero: formatearNumero(serie, numero) },
      });
      return { tipo: c.tipo, comprobanteId: c.id, numeroCompleto: formatearNumero(serie, numero) };
    });

    const resultado = await this.procesador.procesarSiguiente(generado.comprobanteId);
    return interpretarEnvio(resultado, generado, {
      sustantivo: 'el comprobante',
      codigoExito: 'MSG-73',
      exito: `El comprobante ha sido registrado exitosamente ante la SUNAT. Número de serie oficial asignado: ${generado.numeroCompleto}.`,
      falloComunicacion: (d) =>
        `Error de comunicación con la plataforma de la SUNAT: ${d}. El comprobante no fue emitido. Puede reintentar el envío mediante BTN-22 (Reintentar) o volver al listado.`,
    });
  }
}
