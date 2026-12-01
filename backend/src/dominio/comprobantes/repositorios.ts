import type { ComprobanteParaEnvio } from './ServicioTributario';
import type { EstadoComprobante, EstadoPendiente, TipoComprobante } from './Comprobante';
import type { ItemFacturable, TipoTransaccion, TransaccionFacturable } from './TransaccionFacturable';

export interface DatosEmisor {
  id: number;
  ruc: string;
  razonSocial: string;
  direccionFiscal: string;
}

/** Acceso a las transacciones que realizan TransaccionFacturable. */
export interface RepositorioTransaccionesFacturables {
  /** Lee la transacción con bloqueo FOR UPDATE (dentro de la transacción en curso). */
  bloquear(tipo: TipoTransaccion, id: number): Promise<TransaccionFacturable | null>;
  /**
   * marcarComprobanteEmitido(): VentaMoto -> COMPROBANTE_EMITIDO.
   * OrdenServicio no cambia: pasa a ENTREGADO recién al vincular el comprobante (ILA-0007).
   */
  marcarComprobanteEmitido(tipo: TipoTransaccion, id: number, usuarioId: number): Promise<void>;
}

export interface NuevoComprobante {
  tipo: TipoComprobante;
  /** Sin serie ni número mientras el estado sea LISTO (ILA-0016). */
  serie: string | null;
  numero: number | null;
  /** GENERADO por defecto: numerado y listo para el outbox. */
  estado?: EstadoComprobante;
  subtotal: number;
  igv: number;
  total: number;
  emisorId: number;
  clienteId: number;
  tipoTransaccion: TipoTransaccion;
  transaccionId: number;
  detalle: ItemFacturable[];
  usuarioId: number;
}

/** Comprobante leído con FOR UPDATE para enviarlo o eliminarlo (ILA-0021, ILA-0022). */
export interface ComprobanteBloqueado {
  id: number;
  tipo: TipoComprobante;
  estado: EstadoComprobante;
  serie: string | null;
  numero: number | null;
  clienteId: number;
  cliente: string;
  total: number;
  tipoTransaccion: TipoTransaccion;
  transaccionId: number;
}

export interface RepositorioComprobantes {
  bloquearPorId(id: number): Promise<ComprobanteBloqueado | null>;
  /** LISTO -> GENERADO: fija serie, número y el emisor activo (solo si sigue LISTO). */
  asignarNumero(id: number, serie: string, numero: number, emisorId: number): Promise<boolean>;
  eliminar(id: number): Promise<void>;
  emisor(): Promise<DatosEmisor>;
  /** Toma el siguiente número de la serie sin huecos (UPDATE ... RETURNING). */
  siguienteNumero(tipo: TipoComprobante, serie: string): Promise<number>;
  guardar(c: NuevoComprobante): Promise<{ id: number; fechaEmision: Date }>;
  registrarRespuesta(id: number, estado: EstadoComprobante, codigo: string, descripcion: string): Promise<void>;
  /**
   * ILA-0007: comprobante vigente (no RECHAZADO) de la transacción, leído con
   * FOR SHARE para que no cambie mientras se vincula. null si no tiene.
   */
  vigenteDeTransaccion(
    tipo: TipoTransaccion,
    id: number,
  ): Promise<{ id: number; estado: EstadoComprobante; clienteId: number; numeroCompleto: string } | null>;
}

/** Fila de Tab_comprobante_pendiente tomada por un worker, con lo necesario para enviar. */
export interface PendienteTomado {
  id: number;
  comprobanteId: number;
  clave: string;
  intentos: number;
  /** true si el intento anterior fue incierto: consultar antes de reenviar. */
  requiereConsulta: boolean;
  tipoTransaccion: TipoTransaccion;
  transaccionId: number;
  /** Usuario que generó el comprobante (para la auditoría del job). */
  usuarioId: number;
  envio: ComprobanteParaEnvio;
}

export interface RepositorioPendientes {
  crear(comprobanteId: number, clave: string): Promise<number>;
  /**
   * Toma de forma EXCLUSIVA el siguiente pendiente vencido (o el indicado),
   * con SELECT ... FOR UPDATE SKIP LOCKED, y lo pasa a EN_PROCESO.
   * Dos instancias del job nunca toman la misma fila.
   */
  tomarSiguiente(comprobanteId?: number): Promise<PendienteTomado | null>;
  actualizar(
    id: number,
    cambios: { estado: EstadoPendiente; ultimoError?: string | null; reintentarEnSegundos?: number },
  ): Promise<void>;
  /** Pasa a POR_CONCILIAR los EN_PROCESO abandonados (el worker murió a mitad del envío). */
  recuperarAbandonados(minutos: number): Promise<number>;
}

// ------------------------- Consultas (solo lectura) -------------------------

/** Fila de TBL-19, TBL-20 y TBL-21: transacción pendiente de comprobante. */
export interface FilaTransaccionPendiente {
  tipo: TipoTransaccion;
  id: number;
  referencia: string;
  cliente: string;
  tipoDocumento: 'DNI' | 'RUC';
  documento: string;
  total: number;
  fecha: Date;
}

export interface FilaComprobante {
  id: number;
  tipo: TipoComprobante;
  numeroCompleto: string;
  fechaEmision: Date;
  cliente: string;
  total: number;
  estado: EstadoComprobante;
  estadoEnvio: EstadoPendiente | null;
  intentos: number;
  ultimoError: string | null;
  referenciaTransaccion: string;
  codigoRespuesta: string | null;
}

export interface FilaComprobanteSinNumerar {
  id: number;
  numeroInterno: string;
  tipo: TipoComprobante;
  cliente: string;
  total: number;
  fecha: Date;
  estado: EstadoComprobante;
  referenciaTransaccion: string;
}

export interface DocumentoComprobante {
  id: number;
  tipo: TipoComprobante;
  numeroCompleto: string;
  fechaEmision: Date;
  estado: EstadoComprobante;
  emisor: DatosEmisor;
  cliente: { tipoDocumento: string; numeroDocumento: string; nombre: string };
  items: ItemFacturable[];
  subtotal: number;
  igv: number;
  total: number;
  codigoRespuesta: string | null;
  descripcionRespuesta: string | null;
}

export interface ConsultaComprobantes {
  /** documento: DNI para boletas, RUC para facturas, null para ambos (ILA-0020); solo: limita el tipo de transacción. */
  transaccionesPendientes(filtro: {
    documento: 'DNI' | 'RUC' | null;
    texto?: string;
    solo?: TipoTransaccion;
  }): Promise<FilaTransaccionPendiente[]>;
  /** TBL-22 y TBL-23: comprobantes aún sin numeración oficial. */
  listarSinNumerar(estados: EstadoComprobante[], texto?: string): Promise<FilaComprobanteSinNumerar[]>;
  /** Próximo número de la serie (solo referencial para la vista previa). */
  proximoNumero(tipo: TipoComprobante, serie: string): Promise<number>;
  listar(): Promise<FilaComprobante[]>;
  documento(id: number): Promise<DocumentoComprobante | null>;
  /** ILA-0007 (BTN-10): comprobante vigente de la transacción, o null. */
  vigenteDeTransaccion(tipo: TipoTransaccion, id: number): Promise<{ id: number; estado: EstadoComprobante } | null>;
}
