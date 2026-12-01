import { ErrorDominio } from '../compartido/errores';
import { esFechaValida } from './fechas';

// MOD-09 Gastos operativos (EDU-0010, ILA-0039 a ILA-0042); mensajes literales de la ILA.

export interface DatosGasto {
  concepto: string;
  monto: number;
  fecha: string;
  categoriaId: number;
  /** Opcional: sin área el gasto es general (S12). */
  areaId: number | null;
}

export interface GastoOperativo extends DatosGasto {
  id: number;
  version: number;
}

const texto = (v: unknown) => (v == null ? '' : String(v).trim());

const obligatorio = (valor: unknown, campo: string, etiqueta: string): string => {
  const limpio = texto(valor);
  if (!limpio) {
    throw new ErrorDominio('MSG-35', `El campo ${etiqueta} es obligatorio. Por favor, complételo para continuar.`, campo);
  }
  return limpio;
};

export const errorCategoriaInexistente = () =>
  new ErrorDominio('VAL-GASTO', 'La categoría seleccionada no existe.', 'categoriaId');

export const errorAreaGastoInexistente = () =>
  new ErrorDominio('VAL-GASTO', 'El área seleccionada no existe.', 'areaId');

export const errorGastoInexistente = () =>
  new ErrorDominio('NO-ENCONTRADO', 'El gasto operativo seleccionado no existe en el sistema.');

/** ILA-0039 pasos 5 a 7: obligatorios, monto positivo y fecha no futura. */
export function validarGasto(entrada: Record<string, unknown>, hoy: string): DatosGasto {
  const concepto = obligatorio(entrada.concepto, 'concepto', 'Concepto');
  const montoTexto = obligatorio(entrada.monto, 'monto', 'Monto');
  const fecha = obligatorio(entrada.fecha, 'fecha', 'Fecha');
  const categoriaId = Number(obligatorio(entrada.categoriaId, 'categoriaId', 'Categoría'));

  // NUMERIC(12,2): se redondea a céntimos antes de comparar.
  const monto = Math.round(Number(montoTexto) * 100) / 100;
  if (!(monto > 0 && monto < 1e10)) {
    throw new ErrorDominio('MSG-36', 'El monto ingresado no es válido. Debe ser un valor numérico mayor a cero.', 'monto');
  }
  if (!esFechaValida(fecha) || fecha > hoy) {
    throw new ErrorDominio(
      'MSG-37',
      'La fecha ingresada no es válida. Verifique el formato o que no corresponda a una fecha futura.',
      'fecha',
    );
  }
  if (!Number.isInteger(categoriaId) || categoriaId <= 0) throw errorCategoriaInexistente();
  if (concepto.length > 200) {
    throw new ErrorDominio('VAL-GASTO', 'El campo Concepto admite como máximo 200 caracteres.', 'concepto');
  }
  const areaId = texto(entrada.areaId) ? Number(entrada.areaId) : null;
  if (areaId !== null && (!Number.isInteger(areaId) || areaId <= 0)) throw errorAreaGastoInexistente();
  return { concepto, monto, fecha, categoriaId, areaId };
}
