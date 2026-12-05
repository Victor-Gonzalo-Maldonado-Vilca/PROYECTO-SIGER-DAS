export type Rol = 'GERENTE' | 'VENDEDOR' | 'MECANICO';

export interface Usuario {
  id: number;
  usuario: string;
  nombreCompleto: string;
  rol: Rol;
  modulos: string[];
}

export type EstadoVenta = 'SIN_CLIENTE' | 'CON_CLIENTE' | 'COMPROBANTE_EMITIDO';

export type TipoVehiculo = 'MOTO' | 'MOTOCARGUERO';

export interface FilaVentaMoto {
  id: number;
  nroVenta: string;
  fecha: string;
  estado: EstadoVenta;
  marca: string;
  modelo: string;
  anio: number;
  color: string;
  numeroMotor: string;
  numeroChasis: string;
  tipoVehiculo: TipoVehiculo;
  cliente: string | null;
  /** Bloqueo optimista */
  version: number;
  /** null en ventas registradas antes de capturar el precio */
  precio: number | null;
}

// ---------------- MOD-05 Clientes (CU-CLI-01 a CU-CLI-05) ----------------
export type TipoDocumento = 'DNI' | 'RUC';
export type EstadoCliente = 'ACTIVO' | 'INACTIVO';

export interface Cliente {
  id: number;
  tipoDocumento: TipoDocumento | null;
  numeroDocumento: string | null;
  nombre: string;
  telefono: string | null;
  correo: string | null;
  direccion: string | null;
  estado: EstadoCliente;
  version: number;
  fechaRegistro: string;
}

export interface HistorialCliente {
  cliente: Cliente;
  vehiculos: Array<{
    motoId: number;
    placa: string | null;
    marca: string | null;
    modelo: string | null;
    anio: number | null;
    color: string | null;
    origen: 'COMPRA' | 'TALLER';
    nroVenta: string | null;
    fechaVenta: string | null;
  }>;
  ordenes: Array<{
    id: number;
    nroOrden: string;
    fechaRecepcion: string;
    tipoServicio: string;
    descripcion: string;
    estado: string;
    placa: string | null;
  }>;
  proformas: Array<{ id: number; fecha: string; estado: string; total: number; nroOrden: string | null }>;
  comprobantes: Array<{
    id: number;
    numero: string;
    tipo: string;
    fechaEmision: string;
    montoTotal: number;
    estado: string;
    transaccion: string;
  }>;
}

// ---------------- MOD-03 Inventario (CU-INV-01 a CU-INV-06) ----------------
export type TipoCategoria = 'MOTOS' | 'REPUESTOS' | 'ACCESORIOS' | 'SERVICIOS_TALLER';
export type Subcategoria = 'REPUESTO' | 'ACCESORIO';
export type NivelSemaforo = 'VERDE' | 'AMBAR' | 'ROJO' | 'SIN_CONFIGURAR';

export interface Categoria {
  id: number;
  nombre: string;
  tipo: TipoCategoria;
  subcategoria: Subcategoria | null;
  descripcion: string | null;
  version: number;
  productos: number;
}

export interface Producto {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  categoriaId: number;
  categoria: string;
  tipoProducto: Subcategoria | null;
  tipoCategoria: TipoCategoria;
  codigoBarras: string | null;
  stockActual: number;
  stockMinimo: number | null;
  semaforo: NivelSemaforo;
  precioVenta: number;
}

export interface MovimientoKardex {
  id: number;
  fecha: string;
  tipo: 'ENTRADA' | 'SALIDA';
  cantidad: number;
  stockResultante: number;
  destinoTipo: 'MECANICO' | 'CLIENTE' | null;
  destino: string | null;
  ordenServicio: string | null;
  observacion: string | null;
  usuario: string;
}

// MOD-06 Proveedores
export interface Rubro {
  id: number;
  nombre: string;
}

export interface Proveedor {
  id: number;
  codigo: string;
  nombre: string;
  ruc: string;
  direccion: string;
  rubroId: number;
  rubro: string;
  contacto: string;
  telefono: string | null;
  correo: string | null;
  precioCosto: number | null;
  precioVenta: number | null;
  version: number;
}

// MOD-09 Tipos de transacción
export interface TipoTransaccionNegocio {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  estado: 'ACTIVO' | 'INACTIVO';
  fechaCreacion: string;
  version: number;
}

// MOD-09 Gastos operativos
export interface CategoriaGasto {
  id: number;
  nombre: string;
}

export interface Gasto {
  id: number;
  concepto: string;
  monto: number;
  fecha: string;
  categoriaId: number;
  categoria: string;
  areaId: number | null;
  version: number;
}

// MOD-09 Ingresos
export interface AreaNegocio {
  id: number;
  nombre: string;
  habilitada: boolean;
}

export interface Mecanico {
  id: number;
  nombre: string;
}

// Fila de TBL-30 y TBL-38.
export interface IngresoMecanico {
  empleadoId: number;
  mecanico: string;
  servicios: number;
  total: number;
}

export interface Ingreso {
  id: number;
  codigo: string;
  fecha: string;
  area: string;
  monto: number;
  concepto: string;
}

export interface TotalesIngresos {
  areas: { areaId: number; area: string; total: number }[];
  total: number;
}

export interface ReporteGenerado {
  mensaje: string;
  codigoReporte: string;
  detalle: { areaId: number | null; area: string; ingresos: number; egresos: number; utilidad: number }[];
  /** TBL-38; null cuando el área del reporte no es el taller. */
  rendimiento: IngresoMecanico[] | null;
  /** true en reportes anteriores sin copia guardada. */
  rendimientoActual?: boolean;
}

export interface FilaReporte {
  id: number;
  codigo: string;
  tipoPeriodo: 'SEMANAL' | 'MENSUAL';
  desde: string;
  hasta: string;
  area: string;
  fechaGeneracion: string;
}

export type ReporteCompleto = FilaReporte & Pick<ReporteGenerado, 'detalle' | 'rendimiento' | 'rendimientoActual'>;

export interface CategoriaEstadistica {
  id: number;
  nombre: string;
}

export interface ProductosVendidos {
  mensaje?: string;
  productos: { codigo: string; nombre: string; categoria: string; cantidad: number; monto: number }[];
}

export interface ModelosVendidos {
  mensaje?: string;
  modelos: { marca: string; modelo: string; tipoVehiculo: TipoVehiculo; unidades: number; monto: number }[];
}

export interface AlertaStock {
  id: number;
  productoId: number;
  producto: string;
  stock: number;
  umbral: number;
  fechaGeneracion: string;
  fechaResolucion: string | null;
  estado: 'ACTIVA' | 'RESUELTA' | 'DESACTIVADA';
}

export interface ResultadoVentaRepuesto {
  mensaje: string;
  notificaciones: { codigo: string; mensaje: string }[];
}
