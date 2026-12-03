import type { EstadoAlerta } from './AlertasStock';
import type {
  Categoria,
  DatosCategoria,
  DatosProductoNuevo,
  NivelSemaforo,
  Subcategoria,
  TipoCategoria,
  TipoDestino,
} from './Inventario';

/** Producto bloqueado para registrar un movimiento (FOR UPDATE). */
export interface ProductoStock {
  id: number;
  codigo: string;
  nombre: string;
  stockActual: number;
  umbral: number | null;
  /** Precio de venta vigente (Vista Lógica, Tabla 10). */
  precioVenta: number;
}

export interface NuevoMovimiento {
  productoId: number;
  tipo: 'ENTRADA' | 'SALIDA';
  cantidad: number;
  stockResultante: number;
  destino?: { tipo: TipoDestino; id: number; nombre: string };
  observacion: string | null;
  usuarioId: number;
  /** CU-TAL-09 paso 5: salida vinculada a la orden de servicio (ILA-0005). */
  ordenId?: number;
}

/** Repositorio transaccional de MOD-03. */
export interface RepositorioInventario {
  // Categorías (CU-INV-01 a CU-INV-03)
  existeNombreCategoria(nombre: string, excluirId?: number): Promise<boolean>;
  registrarCategoria(datos: DatosCategoria): Promise<number>;
  /** Bloquea la categoría hasta el COMMIT (FOR UPDATE). */
  bloquearCategoria(id: number): Promise<Categoria | null>;
  /** Categoría para clasificar un producto nuevo; FOR SHARE: no puede borrarse mientras tanto. */
  obtenerCategoria(id: number): Promise<Categoria | null>;
  actualizarCategoria(id: number, datos: DatosCategoria): Promise<number>;
  contarProductosDeCategoria(id: number): Promise<number>;
  eliminarCategoria(id: number): Promise<void>;

  // Productos y movimientos (CU-INV-04 y CU-INV-05)
  existeCodigoBarras(codigo: string): Promise<boolean>;
  registrarProducto(datos: DatosProductoNuevo): Promise<{ id: number; codigo: string }>;
  configurarUmbral(productoId: number, umbral: number): Promise<void>;
  /** Lee el producto y lo bloquea (FOR UPDATE): las salidas simultáneas se ordenan. */
  bloquearProducto(id: number): Promise<ProductoStock | null>;
  /** UPDATE del stock (el producto ya está bloqueado). */
  fijarStock(productoId: number, nuevoStock: number): Promise<void>;
  registrarMovimiento(m: NuevoMovimiento): Promise<number>;
  /** SEL-44: destinatario de la salida (mecánico activo o cliente activo). */
  obtenerDestinatario(tipo: TipoDestino, id: number): Promise<string | null>;

  // Alertas de stock mínimo (ILA-0050 y ILA-0052); el producto ya está bloqueado
  hayAlertaActiva(productoId: number): Promise<boolean>;
  generarAlerta(productoId: number, stock: number, umbral: number): Promise<void>;
  resolverAlerta(productoId: number): Promise<void>;
}

// ---------------------------------------------------------------- Lecturas

export interface FilaCategoria extends Categoria {
  productos: number;
}

export interface FilaProducto {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  categoriaId: number;
  categoria: string;
  /** Repuesto o Accesorio (herencia en tabla única: lo da la subcategoría). */
  tipoProducto: Subcategoria | null;
  tipoCategoria: TipoCategoria;
  codigoBarras: string | null;
  stockActual: number;
  stockMinimo: number | null;
  semaforo: NivelSemaforo;
  precioVenta: number;
}

export interface FilaMovimiento {
  id: number;
  fecha: string;
  tipo: 'ENTRADA' | 'SALIDA';
  cantidad: number;
  stockResultante: number;
  destinoTipo: TipoDestino | null;
  destino: string | null;
  /** N.° de la orden de servicio que consumió el repuesto (ILA-0005). */
  ordenServicio: string | null;
  observacion: string | null;
  usuario: string;
}

export interface Destinatario {
  id: number;
  nombre: string;
}

export interface FilaAlerta {
  id: number;
  productoId: number;
  producto: string;
  stock: number;
  umbral: number;
  fechaGeneracion: string;
  fechaResolucion: string | null;
  estado: EstadoAlerta;
}

/** Consultas de solo lectura (RN-INV-08). */
export interface ConsultaInventario {
  listarCategorias(): Promise<FilaCategoria[]>;
  listarProductos(filtro: { texto?: string; categoriaId?: number }): Promise<FilaProducto[]>;
  /** null si el producto no existe. */
  kardex(productoId: number): Promise<{ producto: FilaProducto; movimientos: FilaMovimiento[] } | null>;
  destinatarios(tipo: TipoDestino): Promise<Destinatario[]>;
  /** TBL-36: historial de alertas, la más reciente primero. */
  listarAlertas(): Promise<FilaAlerta[]>;
}
