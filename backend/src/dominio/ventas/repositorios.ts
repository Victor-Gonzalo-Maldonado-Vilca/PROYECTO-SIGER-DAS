import type { NuevaVentaRepuesto } from './VentaRepuesto';
import type { Moto, TipoVehiculo } from './Moto';
import type { EstadoProforma, PartidaProforma } from './Proforma';
import type { EstadoVenta, VentaMoto } from './VentaMoto';

/**
 * Contratos (puertos) que el núcleo necesita. Se implementan en acceso_datos/.
 * El dominio no depende de TypeORM ni de PostgreSQL (Clean Architecture).
 */
export interface RepositorioMotos {
  /** excluirMotoId: en la edición (CU-VEN-08) no se compara la moto consigo misma. */
  existeNumeroMotor(numeroMotor: string, excluirMotoId?: number): Promise<boolean>;
  existeNumeroChasis(numeroChasis: string, excluirMotoId?: number): Promise<boolean>;
  /** CU-VEN-08 paso 8: actualiza los datos técnicos de la moto vendida. */
  actualizarDatos(motoId: number, moto: Moto): Promise<void>;
  /** Inserta en Tab_moto y devuelve el id generado. */
  guardar(moto: Moto): Promise<number>;
  /** ILA-0001: busca la moto por placa y bloquea su fila (FOR UPDATE). */
  bloquearPorPlaca(placa: string): Promise<{ id: number; clienteId: number | null } | null>;
  /** ILA-0001: registra una moto que ingresa al taller (solo placa, color y modelo). */
  registrarRecibida(datos: { placa: string; color: string | null; modelo: string | null; clienteId: number }): Promise<number>;
  /** CU-TAL-03: actualiza color (INP-04) y modelo (INP-05). */
  actualizarDescripcion(motoId: number, color: string | null, modelo: string | null): Promise<void>;
  /** ILA-0003: corrige la placa de la moto de la orden. */
  actualizarPlaca(motoId: number, placa: string): Promise<void>;
}

export interface VentaMotoRegistrada {
  id: number;
  nroVenta: string;
  fecha: Date;
}

export interface VentaParaAsociar {
  id: number;
  nroVenta: string;
  estado: EstadoVenta;
  /** Bloqueo optimista (RNF-0008). */
  version: number;
}

export interface RepositorioVentasMoto {
  /** Inserta en Tab_venta_moto y devuelve id y número de venta generados. */
  guardar(venta: VentaMoto, motoId: number): Promise<VentaMotoRegistrada>;
  /** ILA-0017: lee la venta con FOR UPDATE. */
  bloquear(ventaId: number): Promise<VentaParaAsociar | null>;
  /** ILA-0017 paso 8: guarda la FK del cliente y pasa la venta a CON_CLIENTE. Devuelve la nueva versión. */
  asociarCliente(ventaId: number, clienteId: number): Promise<number>;
  /** CU-VEN-08: lee la venta con FOR UPDATE, con su moto y si ya tiene comprobante. */
  bloquearParaEdicion(ventaId: number): Promise<VentaParaEdicion | null>;
  /** CU-VEN-08 paso 8: actualiza el precio e incrementa la versión. */
  actualizarPrecio(ventaId: number, precio: number): Promise<number>;
  /** ILA-0015 paso 10: DELETE de la venta y de su moto; el llamador ya bloqueó la venta. */
  eliminar(ventaId: number, motoId: number): Promise<void>;
}

export interface VentaParaEdicion extends VentaParaAsociar {
  motoId: number;
  /** Datos de la moto para LBL-04 (ILA-0015). */
  marca?: string;
  modelo?: string;
  /** Comprobante vigente (GENERADO o EMITIDO): la venta ya no puede editarse. */
  tieneComprobante: boolean;
}

/** Fila de TBL-12: cliente encontrado en la búsqueda de ILA-0017. */
export interface FilaClienteBusqueda {
  id: number;
  tipoDocumento: 'DNI' | 'RUC' | null;
  numeroDocumento: string | null;
  nombre: string;
  telefono: string | null;
  estado: 'ACTIVO' | 'INACTIVO';
}

/** Fila del listado TBL-12 (solo lectura). */
export interface FilaVentaMoto {
  id: number;
  nroVenta: string;
  fecha: Date;
  estado: EstadoVenta;
  marca: string;
  modelo: string;
  anio: number;
  color: string;
  numeroMotor: string;
  numeroChasis: string;
  cliente: string | null;
  version: number;
  /** null en ventas registradas antes de capturar el precio. */
  precio: number | null;
  tipoVehiculo: TipoVehiculo;
}

/** Filtros de ILA-0013: INP-36 venta, INP-37 motor, INP-38 chasis e INP-01 cliente; `texto` busca en todos. */
export interface FiltroVentasMoto {
  texto?: string;
  nroVenta?: string;
  numeroMotor?: string;
  numeroChasis?: string;
  cliente?: string;
  soloSinCliente?: boolean;
}

export interface ConsultaVentasMoto {
  /** soloSinCliente: TBL-18 de INT-017 (ventas pendientes de asociación). */
  listar(filtro?: FiltroVentasMoto): Promise<FilaVentaMoto[]>;
  /** Paso 6 de CU-VEN-10: busca clientes por DNI, RUC o nombres (TBL-12). */
  buscarClientes(texto: string): Promise<FilaClienteBusqueda[]>;
}

// ---------------------------------------------------------------- Proformas (EDU-0021)

/** Proforma leída con bloqueo (FOR UPDATE) para editarla o eliminarla. */
export interface ProformaParaEdicion {
  id: number;
  nroProforma: string;
  estado: EstadoProforma;
  ordenId: number | null;
  clienteId: number;
  version: number;
  /** Su orden ya tiene comprobante vigente (MSG-16, «Verificar Restricción de Emisión Tributaria SUNAT»). */
  facturada: boolean;
}

/** Repuesto o accesorio que se puede presupuestar (SEL-05). */
export interface ProductoParaProforma {
  id: number;
  codigo: string;
  nombre: string;
  precioVenta: number;
}

/** Repositorio transaccional de tab_P / tab_DP. */
export interface RepositorioProformas {
  /** Solo productos de categorías Repuestos o Accesorios. */
  productos(ids: number[]): Promise<ProductoParaProforma[]>;
  /** Precondición de ILA-0083: N.° de la proforma Pendiente o Aprobada de la orden, o null. */
  activaDeOrden(ordenId: number): Promise<string | null>;
  /** INSERT de la cabecera en estado PENDIENTE; la BD genera el N.° PRO-AAAA-XXXX. */
  registrar(c: { clienteId: number; ordenId: number | null; total: number; usuarioId: number }): Promise<{
    id: number;
    nroProforma: string;
  }>;
  guardarPartidas(proformaId: number, partidas: PartidaProforma[]): Promise<void>;
  bloquear(id: number): Promise<ProformaParaEdicion | null>;
  /** ILA-0085: DELETE + INSERT de tab_DP. */
  reemplazarPartidas(proformaId: number, partidas: PartidaProforma[]): Promise<void>;
  /** UPDATE de tab_P (estado y total); devuelve la nueva versión. */
  actualizar(id: number, d: { estado: EstadoProforma; total: number; usuarioId: number }): Promise<number>;
  /** ILA-0086: DELETE de tab_P (tab_DP en cascada). */
  eliminar(id: number): Promise<void>;
}

/** Fila de TBL-14. */
export interface FilaProforma {
  id: number;
  nroProforma: string;
  ordenId: number | null;
  nroOrden: string | null;
  cliente: string;
  fecha: Date;
  total: number;
  estado: EstadoProforma;
  facturada: boolean;
}

/** INT_084_DETALLE / formulario de edición. */
export interface DetalleProforma extends FilaProforma {
  version: number;
  clienteId: number;
  documentoCliente: string | null;
  placa: string | null;
  partidas: PartidaProforma[];
}

/** SEL-04: orden apta para presupuestar (Recepcionado o En Proceso, sin proforma activa). */
export interface OrdenPresupuestable {
  id: number;
  nroOrden: string;
  estado: string;
  cliente: string;
  placa: string | null;
}

export interface ClienteParaProforma {
  id: number;
  nombre: string;
  documento: string | null;
}

export interface ConsultaProformas {
  listar(filtro: { texto?: string; estado?: EstadoProforma }): Promise<FilaProforma[]>;
  detalle(id: number): Promise<DetalleProforma | null>;
  ordenesPresupuestables(): Promise<OrdenPresupuestable[]>;
  clientes(texto?: string): Promise<ClienteParaProforma[]>;
}

/** Venta de repuestos (D4): cabecera y detalle se guardan juntos. */
export interface RepositorioVentasRepuesto {
  registrar(venta: NuevaVentaRepuesto): Promise<VentaMotoRegistrada>;
}
