import { ErrorConflicto, ErrorDominio } from '../compartido/errores';

/** EDU-0018: datos fiscales de la empresa (tab_e) y de su representante legal (tab_rl). */
export interface DatosFiscales {
  razonSocial: string;
  ruc: string;
  direccionFiscal: string;
  representante: { nombres: string; dni: string; cargo: string };
}

export interface DatosFiscalesGuardados extends DatosFiscales {
  emisorId: number;
  representanteId: number;
  version: number;
}

export type OperacionFiscal = 'registro' | 'actualizacion';

// MSG-01 y MSG-03 del catálogo; el motivo específico se agrega después de los dos puntos.
const BASE: Record<OperacionFiscal, { codigo: 'MSG-01' | 'MSG-03'; texto: string }> = {
  registro: { codigo: 'MSG-01', texto: 'Error en el registro de datos fiscales' },
  actualizacion: { codigo: 'MSG-03', texto: 'Error en la actualización de datos' },
};

export function errorFiscal(operacion: OperacionFiscal, motivo: string, campo?: string): ErrorDominio {
  return new ErrorDominio(BASE[operacion].codigo, `${BASE[operacion].texto}: ${motivo}`, campo);
}

export function errorFiscalConflicto(operacion: OperacionFiscal, motivo: string, campo?: string): ErrorConflicto {
  return new ErrorConflicto(BASE[operacion].codigo, `${BASE[operacion].texto}: ${motivo}`, campo);
}

export const errorSinDatosFiscales = () => new ErrorDominio('MSG-02', 'No existen datos fiscales registrados');

export const errorBajaFiscal = () => new ErrorDominio('MSG-04', 'Error en la eliminación de datos fiscales');

const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** ILA-0071 paso 6 e ILA-0073 paso 5: obligatoriedad, RUC de 11 dígitos y DNI de 8. */
export function validarDatosFiscales(entrada: Record<string, unknown>, operacion: OperacionFiscal): DatosFiscales {
  const rep = (entrada.representante ?? {}) as Record<string, unknown>;
  const datos: DatosFiscales = {
    razonSocial: texto(entrada.razonSocial),
    ruc: texto(entrada.ruc),
    direccionFiscal: texto(entrada.direccionFiscal),
    representante: { nombres: texto(rep.nombres), dni: texto(rep.dni), cargo: texto(rep.cargo) },
  };
  const obligatorios: Array<[string, string]> = [
    [datos.razonSocial, 'razonSocial'],
    [datos.ruc, 'ruc'],
    [datos.direccionFiscal, 'direccionFiscal'],
    [datos.representante.nombres, 'nombres'],
    [datos.representante.dni, 'dni'],
    [datos.representante.cargo, 'cargo'],
  ];
  const vacio = obligatorios.find(([valor]) => !valor);
  if (vacio) throw errorFiscal(operacion, 'Campos incompletos', vacio[1]);
  if (!/^[0-9]{11}$/.test(datos.ruc)) throw errorFiscal(operacion, 'RUC inválido', 'ruc');
  if (!/^[0-9]{8}$/.test(datos.representante.dni)) throw errorFiscal(operacion, 'DNI inválido', 'dni');
  // Longitudes máximas de las columnas.
  const largos: Array<[string, number, string]> = [
    [datos.razonSocial, 150, 'razonSocial'],
    [datos.direccionFiscal, 200, 'direccionFiscal'],
    [datos.representante.nombres, 150, 'nombres'],
    [datos.representante.cargo, 80, 'cargo'],
  ];
  const largo = largos.find(([valor, max]) => valor.length > max);
  if (largo) throw errorFiscal(operacion, 'Campos incompletos', largo[2]);
  return datos;
}
