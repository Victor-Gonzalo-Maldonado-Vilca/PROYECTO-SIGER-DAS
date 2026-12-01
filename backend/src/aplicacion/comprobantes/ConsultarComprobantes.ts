import { ErrorDominio } from '../../dominio/compartido/errores';
import { calcularTotales, EstadoComprobante, formatearNumero, serieDe } from '../../dominio/comprobantes/Comprobante';
import type { ConsultaComprobantes } from '../../dominio/comprobantes/repositorios';
import { TipoTransaccion } from '../../dominio/comprobantes/TransaccionFacturable';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';
import {
  leerIdTransaccion,
  leerTipoTransaccion,
  PERFIL_BOLETA,
  PERFIL_FACTURA,
  PERFIL_GENERAL,
  rechazarSiNoEmitible,
  type PerfilEmision,
} from './EmisionInmediata';

/** Pantalla de MOD-08 / MOD-04 que pide el listado o la vista previa. */
export type FlujoComprobante = 'BOLETA' | 'FACTURA' | 'GENERAL' | 'VENTA_MOTO';

const PERFILES: Record<FlujoComprobante, PerfilEmision> = {
  BOLETA: PERFIL_BOLETA,
  FACTURA: PERFIL_FACTURA,
  GENERAL: PERFIL_GENERAL,
  VENTA_MOTO: PERFIL_GENERAL,
};

// ILA-0016 pertenece a «Gestión de Venta de Motos» (MOD-04); el resto a MOD-08.
const moduloDe = (flujo: FlujoComprobante) => (flujo === 'VENTA_MOTO' ? Modulos.VENTAS : Modulos.COMPROBANTES);

export function leerFlujo(valor: unknown): FlujoComprobante {
  if (typeof valor === 'string' && valor in PERFILES) return valor as FlujoComprobante;
  throw new ErrorDominio('VAL-FLUJO', 'Seleccione un tipo de comprobante válido.', 'flujo');
}

/** Consultas de INT-016 a INT-022 (TBL-18 a TBL-23, vistas previas, listado y documento). */
export class ConsultarComprobantes {
  constructor(
    private readonly consulta: ConsultaComprobantes,
    private readonly uow: UnidadDeTrabajo,
  ) {}

  /**
   * TBL-19 (boletas, DNI), TBL-20 (facturas, RUC), TBL-21 (ambos, ILA-0020) y TBL-18 (ventas de moto,
   * ILA-0016). Los MSG-59/60, 63/64, 65/66 y 54 los muestra la interfaz según haya o no filtro.
   */
  pendientes(usuario: UsuarioAutenticado | undefined, flujo: FlujoComprobante, texto?: string) {
    autorizar(usuario, moduloDe(flujo));
    const documento = flujo === 'BOLETA' ? 'DNI' : flujo === 'FACTURA' ? 'RUC' : null;
    return this.consulta.transaccionesPendientes({
      documento,
      texto: texto?.trim() || undefined,
      solo: flujo === 'VENTA_MOTO' ? TipoTransaccion.VENTA_MOTO : undefined,
    });
  }

  /** Vista previa: N.° referencial, fecha, LBL-13 tipo, LBL-10 cliente, LBL-11 detalle y LBL-12 total. */
  async vistaPrevia(usuario: UsuarioAutenticado | undefined, flujo: FlujoComprobante, tipoTransaccion: unknown, id: unknown) {
    autorizar(usuario, moduloDe(flujo));
    const tipoT = leerTipoTransaccion(tipoTransaccion);
    const transaccionId = leerIdTransaccion(id);
    // Lectura dentro de una transacción corta: misma regla que usará la emisión.
    const t = await this.uow.ejecutar((r) => r.transacciones.bloquear(tipoT, transaccionId));
    if (!t) throw new ErrorDominio('VAL-TRANSACCION', 'La transacción no existe.', 'transaccion');
    const tipo = rechazarSiNoEmitible(t, PERFILES[flujo]);

    const proximo = await this.consulta.proximoNumero(tipo, serieDe(tipo));
    return {
      tipo,
      numeroReferencial: formatearNumero(serieDe(tipo), proximo),
      fecha: new Date(),
      transaccion: { tipo: t.tipo, id: t.id, referencia: t.referencia },
      cliente: t.cliente,
      items: t.items,
      ...calcularTotales(t.total),
    };
  }

  /** TBL-22 (BORRADOR y LISTO, ILA-0021) y TBL-23 (solo LISTO, ILA-0022). */
  sinNumerar(usuario: UsuarioAutenticado | undefined, soloListos: boolean, texto?: string) {
    autorizar(usuario, Modulos.COMPROBANTES);
    const estados = soloListos ? [EstadoComprobante.LISTO] : [EstadoComprobante.BORRADOR, EstadoComprobante.LISTO];
    return this.consulta.listarSinNumerar(estados, texto?.trim() || undefined);
  }

  /** Paso 7 de ILA-0022: LBL-13 tipo, LBL-10 cliente, LBL-15 N.° interno y LBL-12 total con IGV. */
  async vistaEnvio(usuario: UsuarioAutenticado | undefined, id: number) {
    autorizar(usuario, Modulos.COMPROBANTES);
    const doc = await this.consulta.documento(id);
    if (!doc || doc.estado !== EstadoComprobante.LISTO) {
      throw new ErrorDominio('NO-ENCONTRADO', 'El comprobante no existe o ya no está listo para emisión.');
    }
    return doc;
  }

  listar(usuario: UsuarioAutenticado | undefined) {
    autorizar(usuario, Modulos.COMPROBANTES);
    return this.consulta.listar();
  }

  /** BTN-22 Imprimir o Descargar. */
  async documento(usuario: UsuarioAutenticado | undefined, id: number) {
    autorizar(usuario, Modulos.COMPROBANTES);
    const doc = await this.consulta.documento(id);
    if (!doc) throw new ErrorDominio('NO-ENCONTRADO', 'Comprobante no encontrado.');
    return doc;
  }
}
