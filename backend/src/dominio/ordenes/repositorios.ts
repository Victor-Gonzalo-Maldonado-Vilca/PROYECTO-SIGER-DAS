import type { EstadoOrden, OrdenParaConformidad } from './OrdenServicio';
import type { OrdenParaEliminacion } from './EliminacionOrden';
import type { OrdenParaVinculacion } from './VinculacionComprobante';

/** Ítem de la proforma (servicio o insumo) que se resume en TBL-07. */
export interface ItemServicio {
  tipoItem: 'REPUESTO' | 'SERVICIO';
  descripcion: string;
  cantidad: number;
  subtotal: number;
}

export interface OrdenParaEdicion {
  id: number;
  nroOrden: string;
  estado: EstadoOrden;
  /** Bloqueo optimista (RNF-0008): versión que el usuario vio al abrir el formulario. */
  version: number;
  clienteId: number;
  motoId: number;
  placa: string | null;
  /** ILA-0003: con firma de conformidad no se cambia la placa. */
  tieneConformidad: boolean;
}

export interface RepositorioOrdenesServicio {
  /**
   * Lee la orden con SELECT ... FOR UPDATE: bloquea la fila hasta el fin de la
   * transacción, de modo que dos conformidades simultáneas para la misma orden
   * se ejecuten una después de la otra.
   */
  bloquearParaConformidad(ordenId: number): Promise<OrdenParaConformidad | null>;
  itemsDeProforma(proformaId: number): Promise<ItemServicio[]>;
  cambiarEstado(ordenId: number, nuevo: EstadoOrden): Promise<void>;
  /** CU-TAL-03: lee la orden con FOR UPDATE para editarla. */
  bloquearParaEdicion(ordenId: number): Promise<OrdenParaEdicion | null>;
  /** CU-TAL-03 paso 8: UPDATE de los datos de la orden; incrementa la versión. */
  actualizarDatos(ordenId: number, d: { tipoServicio: string; descripcion: string; estado: EstadoOrden }): Promise<number>;
  /** ILA-0004: orden con bloqueo FOR UPDATE y el conteo de firmas y movimientos asociados. */
  bloquearParaEliminacion(ordenId: number): Promise<OrdenParaEliminacion | null>;
  /** ILA-0004 paso 7: DELETE físico (el historial de estados cae en cascada). */
  eliminar(ordenId: number): Promise<void>;
  /** ILA-0007: orden con bloqueo FOR UPDATE y el conteo de sus servicios y repuestos. */
  bloquearParaVinculacion(ordenId: number): Promise<OrdenParaVinculacion | null>;
  /**
   * ILA-0007 pasos 10 y 11: guarda la FK al comprobante y pasa la orden a
   * ENTREGADO (la trazabilidad se registra aparte con RepositorioHistorialOrden).
   */
  vincularComprobante(ordenId: number, comprobanteId: number, usuarioId: number): Promise<void>;
  /** RN-TAL-02: ¿la moto tiene una orden Recepcionado o En Proceso? Devuelve su N.° o null. */
  ordenActivaDeMoto(motoId: number): Promise<string | null>;
  /** ILA-0001 paso 7: INSERT con estado RECEPCIONADO; la BD genera el N.° ORD-AAAA-XXXX. */
  registrar(o: {
    clienteId: number;
    motoId: number;
    tipoServicio: string;
    descripcion: string;
  }): Promise<{ id: number; nroOrden: string; fechaRecepcion: Date }>;
}

export interface RepositorioHistorialOrden {
  /** anterior = null en el registro inicial de la orden (ILA-0001 paso 8). */
  registrar(e: { ordenId: number; anterior: EstadoOrden | null; nuevo: EstadoOrden; usuarioId: number }): Promise<void>;
}

/** ILA-0005: DetalleOrdenRepuesto (tab_DOR). */
export interface RepositorioRepuestosOrden {
  /**
   * INSERT en tab_DOR con el precio de venta vigente. Si el repuesto ya estaba en
   * la orden, suma la cantidad al renglón y conserva su precio unitario.
   */
  imputar(d: {
    ordenId: number;
    productoId: number;
    cantidad: number;
    precioUnitario: number;
    usuarioId: number;
  }): Promise<{ cantidadTotal: number; precioUnitario: number }>;
  /** CU-TAL-06 paso 2: renglones de la orden con bloqueo (FOR UPDATE). */
  bloquearDetalle(ordenId: number): Promise<Array<{ productoId: number; cantidad: number; precioUnitario: number }>>;
  /** CU-TAL-06 paso 8: UPDATE de la cantidad del renglón. */
  actualizarCantidad(ordenId: number, productoId: number, cantidad: number): Promise<void>;
  /** CU-TAL-06 paso 8: DELETE del renglón (repuesto retirado). */
  eliminar(ordenId: number, productoId: number): Promise<void>;
}

export interface NuevaConformidad {
  ordenId: number;
  proformaId: number | null;
  kilometraje: number;
  trabajosRealizados: string;
  insumosEmpleados: string;
  precioTotal: number;
  firmaPng: Buffer;
  usuarioId: number;
}

/** ILA-0077 / ILA-0078: conformidad leída con FOR UPDATE junto con el estado de su orden. */
export interface ConformidadBloqueada {
  id: number;
  nroConformidad: string;
  version: number;
  ordenId: number;
  nroOrden: string;
  estadoOrden: EstadoOrden;
  comprobanteId: number | null;
}

export interface RepositorioConformidades {
  guardar(c: NuevaConformidad): Promise<{ id: number; nroConformidad: string; fechaEmision: Date }>;
  bloquear(conformidadId: number): Promise<ConformidadBloqueada | null>;
  /** ILA-0077 paso 7: UPDATE de kilometraje y observaciones; devuelve la nueva versión. */
  actualizar(conformidadId: number, d: { kilometraje: number; observaciones: string | null }): Promise<number>;
  /** ILA-0078 paso 5: DELETE de la conformidad (la firma se descarta con ella). */
  eliminar(conformidadId: number): Promise<void>;
}

// ------------------------- Consultas (solo lectura) -------------------------

/** Opción del selector SEL-04. */
export interface OrdenApta {
  id: number;
  nroOrden: string;
  estado: EstadoOrden;
  placa: string | null;
  cliente: string;
}

/** Resumen de solo lectura: TBL-05 cliente, TBL-06 vehículo, TBL-07 servicios. */
export interface ResumenOrden {
  orden: { id: number; nroOrden: string; estado: EstadoOrden; tipoServicio: string; descripcion: string };
  cliente: { tipoDocumento: string; numeroDocumento: string; nombre: string; telefono: string | null };
  vehiculo: { placa: string | null; marca: string; modelo: string; anio: number; color: string };
  servicios: ItemServicio[];
  precioTotal: number;
}

export interface FilaConformidad {
  id: number;
  nroConformidad: string;
  fechaEmision: Date;
  nroOrden: string;
  placa: string | null;
  cliente: string;
  kilometraje: number;
  precioTotal: number;
}

/** Fila del listado de órdenes (consulta básica, CU-TAL-02). */
export interface FilaOrden {
  id: number;
  nroOrden: string;
  fechaRecepcion: Date;
  estado: EstadoOrden;
  tipoServicio: string;
  descripcion: string;
  cliente: string;
  telefono: string | null;
  placa: string | null;
  modelo: string | null;
}

/** Detalle de la orden para INT-003 (formulario de edición + línea de tiempo de Tab_trazabilidad). */
export interface DetalleOrden extends FilaOrden {
  version: number;
  color: string | null;
  /** ILA-0002 paso 5: firma de conformidad registrada, si existe. */
  conformidad: { nroConformidad: string; fechaEmision: Date } | null;
  historial: Array<{ estadoAnterior: EstadoOrden | null; estadoNuevo: EstadoOrden; usuario: string; fechaHora: Date }>;
}

/** Renglón de tab_DOR que se muestra en INT-005. */
export interface FilaRepuestoOrden {
  productoId: number;
  codigo: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  fechaRegistro: Date;
  usuario: string;
}

/** Opción del selector SEL-05 (repuestos y accesorios del almacén). */
export interface OpcionRepuesto {
  id: number;
  codigo: string;
  nombre: string;
  categoria: string;
  codigoBarras: string | null;
  stockActual: number;
  precioVenta: number;
}

/** SEL-04 de INT-007: orden Finalizado sin comprobante vinculado. */
export interface OrdenPorVincular {
  id: number;
  nroOrden: string;
  cliente: string;
  placa: string | null;
  /** false = «Pendiente de Facturación» (aún no hay comprobante emitido). */
  comprobanteEmitido: boolean;
}

/** INT-007: TBL-05 cliente, TBL-06 vehículo, TBL-07 servicios y TBL-02 repuestos. */
export interface DetalleVinculacion {
  orden: { id: number; nroOrden: string; estado: EstadoOrden; comprobanteId: number | null; fechaVinculacion: Date | null };
  cliente: { nombre: string; tipoDocumento: string | null; numeroDocumento: string | null; telefono: string | null };
  vehiculo: { placa: string | null; modelo: string | null; color: string | null };
  servicios: Array<{ descripcion: string; cantidad: number; subtotal: number }>;
  repuestos: FilaRepuestoOrden[];
}

export interface ConsultaOrdenes {
  listar(filtro?: { texto?: string }): Promise<FilaOrden[]>;
  /** ILA-0007 SEL-04. */
  porVincular(): Promise<OrdenPorVincular[]>;
  /** ILA-0007 paso 2. null si la orden no existe. */
  detalleVinculacion(ordenId: number): Promise<DetalleVinculacion | null>;
  /** ILA-0005: repuestos ya asignados a la orden (tab_DOR). */
  repuestos(ordenId: number): Promise<FilaRepuestoOrden[]>;
  /** SEL-05: repuestos y accesorios buscados por nombre, código o código de barras. */
  catalogoRepuestos(texto?: string): Promise<OpcionRepuesto[]>;
  detalle(ordenId: number): Promise<DetalleOrden | null>;
  /** Próximo N.° (solo referencial para mostrarlo al abrir el formulario, paso 2). */
  proximoNumero(): Promise<string>;
}

/** ILA-0076 paso 9: documento completo en solo lectura. */
export interface DetalleConformidad extends FilaConformidad {
  version: number;
  ordenId: number;
  trabajosRealizados: string;
  insumosEmpleados: string;
  observaciones: string | null;
  usuario: string;
  /** La orden ya tiene comprobante vinculado: la conformidad no se puede eliminar. */
  eliminable: boolean;
}

export interface FiltroConformidades {
  /** INP-18: N.° de orden, placa o cliente. */
  texto?: string;
  desde?: string | null;
  hasta?: string | null;
}

export interface ConsultaConformidades {
  ordenesAptas(): Promise<OrdenApta[]>;
  resumenOrden(ordenId: number): Promise<ResumenOrden | null>;
  listar(filtro?: FiltroConformidades): Promise<FilaConformidad[]>;
  detalle(conformidadId: number): Promise<DetalleConformidad | null>;
  firma(conformidadId: number): Promise<Buffer | null>;
}
