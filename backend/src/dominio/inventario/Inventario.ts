import { ErrorDominio } from '../compartido/errores';

/**
 * MOD-03 Inventario y Repuestos (Vista Lógica §7.4.3, Fig. 5; ficha FD-DCU-03).
 *  - EDU-0009 Categorías (CU-INV-01 a CU-INV-03)
 *  - EDU-0013 Productos: entrada, salida y kardex (CU-INV-04 a CU-INV-06)
 *  - EDU-0012 Umbral de stock y semáforo (stock mínimo capturado al dar de alta)
 */

// ---------------------------------------------------------------- Categoría

/** Enumeración TipoCategoria (Fig. 5). */
export type TipoCategoria = 'MOTOS' | 'REPUESTOS' | 'ACCESORIOS' | 'SERVICIOS_TALLER';
export const TIPOS_CATEGORIA: TipoCategoria[] = ['MOTOS', 'REPUESTOS', 'ACCESORIOS', 'SERVICIOS_TALLER'];
/** SEL-19: subcategoría (RN-INV-01: distingue Repuesto de Accesorio). */
export type Subcategoria = 'REPUESTO' | 'ACCESORIO';

export interface DatosCategoria {
  nombre: string;
  tipo: TipoCategoria;
  subcategoria: Subcategoria | null;
  descripcion: string | null;
}

export interface Categoria extends DatosCategoria {
  id: number;
  version: number;
}

/** RN-INV-01 / RN-INV-03: solo los tipos Repuestos y Accesorios llevan subcategoría. */
export const requiereSubcategoria = (tipo: TipoCategoria) => tipo === 'REPUESTOS' || tipo === 'ACCESORIOS';

/** Solo las categorías con subcategoría (Repuesto/Accesorio) clasifican productos de almacén. */
export const admiteProductos = requiereSubcategoria;

const texto = (v: unknown) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : v == null ? '' : String(v).trim());

/** Paso 9 de CU-INV-01 y paso 7 de CU-INV-02. */
export function validarCategoria(entrada: Record<string, unknown>): DatosCategoria {
  const nombre = texto(entrada.nombre);
  if (!nombre) throw new ErrorDominio('MSG-103', 'Ingrese el nombre de la categoría.', 'nombre');
  if (nombre.length > 80) throw new ErrorDominio('MSG-103', 'El nombre admite como máximo 80 caracteres.', 'nombre');

  const tipo = texto(entrada.tipo).toUpperCase() as TipoCategoria;
  if (!TIPOS_CATEGORIA.includes(tipo)) {
    throw new ErrorDominio('MSG-104', 'Seleccione el tipo de categoría.', 'tipo');
  }

  // Flujos 4.a / 5.a: en Motos o Servicios de Taller la subcategoría se limpia.
  let subcategoria: Subcategoria | null = null;
  if (requiereSubcategoria(tipo)) {
    const sub = texto(entrada.subcategoria).toUpperCase();
    if (sub !== 'REPUESTO' && sub !== 'ACCESORIO') {
      throw new ErrorDominio(
        'MSG-105',
        'Seleccione obligatoriamente la subcategoría: Repuesto o Accesorio.',
        'subcategoria',
      );
    }
    subcategoria = sub;
  }

  const descripcion = texto(entrada.descripcion);
  if (descripcion.length > 300) {
    throw new ErrorDominio('VAL-CATEGORIA', 'La descripción admite como máximo 300 caracteres.', 'descripcion');
  }
  return { nombre, tipo, subcategoria, descripcion: descripcion || null };
}

// ---------------------------------------------------------------- Producto

/** Enumeración NivelSemaforo (Fig. 5) más «Sin configurar» (RN-INV-09). */
export type NivelSemaforo = 'VERDE' | 'AMBAR' | 'ROJO' | 'SIN_CONFIGURAR';

/**
 * CU-INV-08 paso 3: «Margen de Holgura». La ficha no fija su valor; se usa 1.5
 * (ámbar cuando el stock está a menos del 50 % por encima del mínimo).
 * Pendiente de confirmar con el cliente.
 */
export const MARGEN_HOLGURA = 1.5;

export function calcularSemaforo(stock: number, umbral: number | null): NivelSemaforo {
  if (umbral == null) return 'SIN_CONFIGURAR';
  if (stock <= umbral) return 'ROJO';
  if (stock <= Math.ceil(umbral * MARGEN_HOLGURA)) return 'AMBAR';
  return 'VERDE';
}

/** Entero positivo mayor que cero (MSG-163). */
export function validarCantidad(valor: unknown, campo = 'cantidad'): number {
  const n = typeof valor === 'number' ? valor : Number(texto(valor));
  if (texto(valor) === '' || !Number.isInteger(n) || n <= 0 || n > 100000) {
    throw new ErrorDominio('MSG-163', 'La cantidad debe ser un número entero mayor que cero.', campo);
  }
  return n;
}

export interface DatosProductoNuevo {
  nombre: string;
  descripcion: string | null;
  categoriaId: number;
  /** INP-74: stock mínimo (umbral). null = sin configurar. */
  stockMinimo: number | null;
  /** INP-92: código de barras o QR (RN-INV-06: único). */
  codigoBarras: string | null;
  /** Precio de venta (Vista Lógica, Tabla 10; la ficha FD-DCU-03 no lo trae). */
  precioVenta: number;
}

/** Flujo 3.a de CU-INV-04: alta de producto nuevo (MSG-162). */
export function validarProductoNuevo(entrada: Record<string, unknown>): DatosProductoNuevo {
  const nombre = texto(entrada.nombre);
  if (!nombre) throw new ErrorDominio('MSG-162', 'Ingrese el nombre del producto.', 'nombre');
  if (nombre.length > 120) throw new ErrorDominio('MSG-162', 'El nombre admite como máximo 120 caracteres.', 'nombre');

  const categoriaId = Number(entrada.categoriaId);
  if (!Number.isInteger(categoriaId) || categoriaId <= 0) {
    throw new ErrorDominio('MSG-162', 'Seleccione la categoría del producto.', 'categoriaId');
  }

  const minimoTexto = texto(entrada.stockMinimo);
  let stockMinimo: number | null = null;
  if (minimoTexto !== '') {
    const n = Number(minimoTexto);
    if (!Number.isInteger(n) || n < 0) {
      throw new ErrorDominio('MSG-134', 'El stock mínimo debe ser un número entero mayor o igual a cero.', 'stockMinimo');
    }
    stockMinimo = n;
  }

  const codigoBarras = texto(entrada.codigoBarras).replace(/\s/g, '');
  if (codigoBarras && !/^[A-Za-z0-9\-_.]{4,40}$/.test(codigoBarras)) {
    throw new ErrorDominio(
      'VAL-CODIGO',
      'El código de barras/QR debe tener entre 4 y 40 letras, números o guiones.',
      'codigoBarras',
    );
  }

  const descripcion = texto(entrada.descripcion);
  if (descripcion.length > 300) {
    throw new ErrorDominio('VAL-PRODUCTO', 'La descripción admite como máximo 300 caracteres.', 'descripcion');
  }
  return {
    nombre,
    descripcion: descripcion || null,
    categoriaId,
    stockMinimo,
    codigoBarras: codigoBarras || null,
    precioVenta: validarPrecioVenta(entrada.precioVenta),
  };
}

/** Precio de venta en soles: opcional (0 si se deja vacío), hasta 2 decimales. */
export function validarPrecioVenta(valor: unknown): number {
  const t = texto(valor).replace(',', '.');
  if (t === '') return 0;
  const n = Number(t);
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(t) || !Number.isFinite(n)) {
    throw new ErrorDominio(
      'VAL-PRECIO',
      'El precio de venta debe ser un monto mayor o igual a cero con hasta dos decimales.',
      'precioVenta',
    );
  }
  return n;
}

/** Observación / referencia (INP-94). */
export function validarObservacion(valor: unknown): string | null {
  const obs = texto(valor);
  if (obs.length > 200) {
    throw new ErrorDominio('VAL-OBSERVACION', 'La referencia admite como máximo 200 caracteres.', 'observacion');
  }
  return obs || null;
}

/** SEL-43: destino de la salida (CU-INV-05). */
export type TipoDestino = 'MECANICO' | 'CLIENTE';
