import { ErrorDominio } from '../compartido/errores';
import { esFechaValida } from './fechas';

// MOD-09 Ingresos por área (EDU-0014, ILA-0056, ILA-0057, ILA-0059); textos de la ILA y la ESP.

export interface DatosIngreso {
  areaId: number;
  monto: number;
  concepto: string;
  fecha: string;
  usuarioId: number;
}

export interface Ingreso extends DatosIngreso {
  id: number;
  codigo: string;
}

export interface AreaNegocio {
  id: number;
  nombre: string;
  /** «Servicio de Taller» espera a los mecánicos de ILA-0027 (S16). */
  habilitada: boolean;
}

const texto = (v: unknown) => (v == null ? '' : String(v).trim());

const errorRegistro = (mensaje: string, campo: string) => new ErrorDominio('LBL-20', mensaje, campo);

export const errorAreaNoSeleccionada = () => errorRegistro('Debe seleccionar un área de negocio.', 'areaId');

export const errorAreaNoHabilitada = (nombre: string) =>
  new ErrorDominio('AREA-NO-HABILITADA', `El área «${nombre}» aún no está habilitada para registrar ingresos.`, 'areaId');

/** ILA-0056 paso 8; INP-64 vacío toma la fecha actual. */
export function validarIngreso(entrada: Record<string, unknown>, hoy: string): Omit<DatosIngreso, 'usuarioId'> {
  const areaId = Number(texto(entrada.areaId));
  if (!Number.isInteger(areaId) || areaId <= 0) throw errorAreaNoSeleccionada();
  // NUMERIC(12,2): se redondea a céntimos antes de comparar.
  const monto = Math.round(Number(texto(entrada.monto)) * 100) / 100;
  if (!(monto > 0 && monto < 1e10)) throw errorRegistro('El monto debe ser un valor numérico mayor a cero.', 'monto');
  const concepto = texto(entrada.concepto);
  if (!concepto) throw errorRegistro('El concepto del ingreso no puede estar vacío.', 'concepto');
  if (concepto.length > 200) {
    throw errorRegistro('El campo Concepto admite como máximo 200 caracteres.', 'concepto');
  }
  const fecha = texto(entrada.fecha) || hoy;
  if (!esFechaValida(fecha) || fecha > hoy) {
    throw errorRegistro('La fecha de registro no es válida ni puede ser futura.', 'fecha');
  }
  return { areaId, monto, concepto, fecha };
}
