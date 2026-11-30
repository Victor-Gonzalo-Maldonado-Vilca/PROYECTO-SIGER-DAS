import { ErrorConflicto, ErrorDominio } from '../compartido/errores';

// MOD-06 Proveedores (EDU-0006, ILA-0023 a ILA-0026); mensajes literales de la ILA.

export interface DatosProveedor {
  nombre: string;
  ruc: string;
  direccion: string;
  rubroId: number;
  contacto: string;
  telefono: string | null;
  correo: string | null;
}

/** ILA-0025: editables; nombre y RUC quedan en solo lectura. */
export interface CambiosProveedor extends Omit<DatosProveedor, 'nombre' | 'ruc'> {
  precioCosto: number | null;
  precioVenta: number | null;
}

export interface Proveedor extends DatosProveedor, CambiosProveedor {
  id: number;
  codigo: string;
  version: number;
}

const texto = (v: unknown) => (v == null ? '' : String(v).trim());

const obligatorio = (valor: unknown, campo: string, etiqueta: string): string => {
  const limpio = texto(valor);
  if (!limpio) {
    throw new ErrorDominio('MSG-74', `El campo ${etiqueta} es obligatorio. Por favor, complételo para continuar.`, campo);
  }
  return limpio;
};

const limitado = (valor: string, maximo: number, campo: string, etiqueta: string): string => {
  if (valor.length > maximo) {
    throw new ErrorDominio('VAL-PROVEEDOR', `El campo ${etiqueta} admite como máximo ${maximo} caracteres.`, campo);
  }
  return valor;
};

const opcional = (valor: unknown, maximo: number, campo: string, etiqueta: string): string | null =>
  limitado(texto(valor), maximo, campo, etiqueta) || null;

export const errorRubroInexistente = () =>
  new ErrorDominio('VAL-PROVEEDOR', 'El rubro seleccionado no existe.', 'rubroId');

export const errorProveedorInexistente = () =>
  new ErrorDominio('NO-ENCONTRADO', 'El proveedor seleccionado no existe en el sistema.');

export const errorRucDuplicado = () =>
  new ErrorConflicto(
    'MSG-76',
    'El proveedor con el RUC ingresado ya se encuentra registrado en el sistema. No es posible crear un registro duplicado.',
    'ruc',
  );

// Atributos que se capturan al registrar y también se pueden actualizar.
function validarContacto(entrada: Record<string, unknown>) {
  const direccion = obligatorio(entrada.direccion, 'direccion', 'Dirección');
  const rubroId = Number(obligatorio(entrada.rubroId, 'rubroId', 'Rubro'));
  const contacto = obligatorio(entrada.contacto, 'contacto', 'Nombre de Contacto');
  if (!Number.isInteger(rubroId) || rubroId <= 0) throw errorRubroInexistente();
  return {
    direccion: limitado(direccion, 200, 'direccion', 'Dirección'),
    rubroId,
    contacto: limitado(contacto, 100, 'contacto', 'Nombre de Contacto'),
    telefono: opcional(entrada.telefono, 20, 'telefono', 'Teléfono de Contacto'),
    correo: opcional(entrada.correo, 100, 'correo', 'Correo Electrónico de Contacto'),
  };
}

/** ILA-0023 pasos 6 y 7: obligatorios y formato del RUC. */
export function validarRegistroProveedor(entrada: Record<string, unknown>): DatosProveedor {
  const nombre = obligatorio(entrada.nombre, 'nombre', 'Nombre del Proveedor');
  const ruc = obligatorio(entrada.ruc, 'ruc', 'RUC');
  const resto = validarContacto(entrada);
  if (!/^\d{11}$/.test(ruc)) {
    throw new ErrorDominio(
      'MSG-75',
      'El RUC ingresado no es válido. Debe contener exactamente 11 dígitos numéricos sin espacios ni caracteres especiales.',
      'ruc',
    );
  }
  return { nombre: limitado(nombre, 150, 'nombre', 'Nombre del Proveedor'), ruc, ...resto };
}

// NUMERIC(12,2): se redondea a céntimos y NaN marca un valor no representable.
const importe = (valor: unknown): number | null => {
  const limpio = texto(valor);
  if (!limpio) return null;
  const n = Math.round(Number(limpio) * 100) / 100;
  return n < 1e10 ? n : NaN;
};

/** ILA-0025 pasos 8 a 10: obligatorios, costo positivo y margen positivo. */
export function validarActualizacionProveedor(entrada: Record<string, unknown>): CambiosProveedor {
  const resto = validarContacto(entrada);
  const precioCosto = importe(entrada.precioCosto);
  const precioVenta = importe(entrada.precioVenta);
  if (precioCosto !== null && !(precioCosto > 0)) {
    throw new ErrorDominio(
      'MSG-80',
      'El precio de costo ingresado no es válido. Debe ser un valor numérico positivo mayor a cero.',
      'precioCosto',
    );
  }
  if (precioVenta !== null && !(precioCosto !== null && precioVenta > precioCosto)) {
    throw new ErrorDominio(
      'MSG-81',
      'El precio de venta debe ser mayor al precio de costo para garantizar un margen de utilidad positivo en la operación comercial.',
      'precioVenta',
    );
  }
  return { ...resto, precioCosto, precioVenta };
}
