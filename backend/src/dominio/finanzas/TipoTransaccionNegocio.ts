import { ErrorConflicto, ErrorDominio } from '../compartido/errores';

// MOD-09 Tipos de transacción (EDU-0003, ILA-0008 a ILA-0011); mensajes literales de la ILA.

export type EstadoTipoTransaccion = 'ACTIVO' | 'INACTIVO';

// SEL-11: la ILA no define las opciones (supuesto S9 del ODD).
export const MOTIVOS_BAJA_TIPO = [
  'Registrado por error',
  'Registro duplicado',
  'Línea de negocio descontinuada',
  'Otro',
];

export interface DatosTipoTransaccion {
  nombre: string;
  descripcion: string | null;
  estado: EstadoTipoTransaccion;
}

export interface TipoTransaccionNegocio extends DatosTipoTransaccion {
  id: number;
  codigo: string;
  fechaCreacion: Date;
  version: number;
}

const texto = (v: unknown) => (v == null ? '' : String(v).trim());

export const esEstadoTipo = (v: unknown): v is EstadoTipoTransaccion => v === 'ACTIVO' || v === 'INACTIVO';

export const errorNombreRegistrado = () =>
  new ErrorConflicto(
    'MSG-18',
    'El tipo de transacción ingresado ya se encuentra registrado en el sistema. Por favor, ingrese un nombre diferente.',
    'nombre',
  );

export const errorNombreDeOtroTipo = () =>
  new ErrorConflicto(
    'MSG-41',
    'El nombre ingresado ya está registrado para otro tipo de transacción. Por favor, ingrese un nombre diferente.',
    'nombre',
  );

export const errorTipoEnUso = () =>
  new ErrorConflicto(
    'MSG-44',
    'El tipo de transacción no puede ser eliminado porque se encuentra asociado a operaciones comerciales activas en el sistema.',
  );

export const errorTipoInexistente = () =>
  new ErrorDominio('NO-ENCONTRADO', 'El tipo de transacción seleccionado no existe en el sistema.');

const limitado = (valor: string, maximo: number, campo: string, etiqueta: string): string => {
  if (valor.length > maximo) {
    throw new ErrorDominio('VAL-TIPO', `El campo ${etiqueta} admite como máximo ${maximo} caracteres.`, campo);
  }
  return valor;
};

/** ILA-0008 pasos 8 y 10, ILA-0010 pasos 9 y 11: nombre y estado obligatorios. */
export function validarTipoTransaccion(entrada: Record<string, unknown>): DatosTipoTransaccion {
  const nombre = texto(entrada.nombre);
  if (!nombre) {
    throw new ErrorDominio(
      'MSG-17',
      'El campo Nombre del tipo de transacción es obligatorio. Por favor, complételo para continuar.',
      'nombre',
    );
  }
  if (!esEstadoTipo(entrada.estado)) {
    throw new ErrorDominio('MSG-19', 'Debe seleccionar un estado para el tipo de transacción antes de continuar.', 'estado');
  }
  return {
    nombre: limitado(nombre, 80, 'nombre', 'Nombre'),
    descripcion: limitado(texto(entrada.descripcion), 300, 'descripcion', 'Descripción') || null,
    estado: entrada.estado,
  };
}

/** ILA-0011 paso 12: SEL-11 obligatorio, INP-29 opcional. */
export function validarBajaTipo(entrada: Record<string, unknown>) {
  const motivo = texto(entrada.motivo);
  if (!MOTIVOS_BAJA_TIPO.includes(motivo)) {
    throw new ErrorDominio('MSG-32', 'Debe seleccionar el motivo de eliminación antes de continuar.', 'motivo');
  }
  const observaciones = limitado(texto(entrada.observaciones), 300, 'observaciones', 'Observaciones') || null;
  return { motivo, observaciones };
}
