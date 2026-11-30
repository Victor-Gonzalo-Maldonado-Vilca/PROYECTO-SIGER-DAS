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

export interface Proveedor extends DatosProveedor {
  id: number;
  codigo: string;
  precioCosto: number | null;
  precioVenta: number | null;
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
