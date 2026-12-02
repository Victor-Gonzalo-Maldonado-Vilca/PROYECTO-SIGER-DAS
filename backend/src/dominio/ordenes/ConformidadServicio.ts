import { ErrorDominio } from '../compartido/errores';

/**
 * Entidad ConformidadServicio (Vista Lógica, MOD-02, Fig. 4).
 * Documenta el trabajo realizado, los insumos, el kilometraje, el precio total
 * y la firma de conformidad del cliente capturada en PAD-01.
 */

/** MSG-05 «Error en el registro de conformidad» (indica el motivo). */
export function errorConformidad(motivo: string, campo?: string): ErrorDominio {
  return new ErrorDominio('MSG-05', `Error en el registro de conformidad: ${motivo}`, campo);
}

const FIRMA_PNG_CABECERA = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const FIRMA_TAMANO_MAXIMO = 500 * 1024; // 500 KB

export interface EntradaConformidad {
  ordenId: number;
  kilometraje: number;
  firmaPng: Buffer;
}

/**
 * Paso 8 de ILA-0075: ¿hay orden seleccionada, datos íntegros y trazo de PAD-01 no vacío?
 * La firma llega como data URL «data:image/png;base64,...».
 * (Que el trazo no esté vacío lo controla también la interfaz, que solo envía la
 * firma si el usuario dibujó en el panel.)
 */
export function validarEntradaConformidad(entrada: {
  ordenId?: unknown;
  kilometraje?: unknown;
  firma?: unknown;
}): EntradaConformidad {
  const ordenId = Number(entrada.ordenId);
  if (!Number.isInteger(ordenId) || ordenId <= 0) {
    throw errorConformidad('seleccione una orden de servicio', 'ordenId');
  }

  if (entrada.kilometraje === undefined || entrada.kilometraje === null || entrada.kilometraje === '') {
    throw errorConformidad('ingrese el kilometraje', 'kilometraje');
  }
  const kilometraje = Number(entrada.kilometraje);
  if (!Number.isInteger(kilometraje) || kilometraje < 0) {
    throw errorConformidad('el kilometraje debe ser un número entero mayor o igual a 0', 'kilometraje');
  }

  const prefijo = 'data:image/png;base64,';
  if (typeof entrada.firma !== 'string' || !entrada.firma.startsWith(prefijo)) {
    throw errorConformidad('falta la firma del cliente en PAD-01', 'firma');
  }
  const firmaPng = Buffer.from(entrada.firma.slice(prefijo.length), 'base64');
  if (firmaPng.length <= FIRMA_PNG_CABECERA.length || !firmaPng.subarray(0, 8).equals(FIRMA_PNG_CABECERA)) {
    throw errorConformidad('la firma capturada no es válida', 'firma');
  }
  if (firmaPng.length > FIRMA_TAMANO_MAXIMO) {
    throw errorConformidad('la imagen de la firma supera los 500 KB', 'firma');
  }

  return { ordenId, kilometraje, firmaPng };
}

export const MSG_06 = 'No se encontraron conformidades con los criterios ingresados.';

/** MSG-07 «Error en la actualización de conformidad» (indica el motivo). */
export function errorActualizacionConformidad(motivo: string, campo?: string): ErrorDominio {
  return new ErrorDominio('MSG-07', `Error en la actualización de conformidad: ${motivo}`, campo);
}

/** MSG-08 «Error en la eliminación de la conformidad» (indica el motivo). */
export function errorEliminacionConformidad(motivo: string): ErrorDominio {
  return new ErrorDominio('MSG-08', `Error en la eliminación de la conformidad: ${motivo}`);
}

export interface EdicionConformidad {
  version: number;
  kilometraje: number;
  observaciones: string | null;
}

/** ILA-0077 paso 5: solo kilometraje y observaciones; los montos y la firma no se reciben. */
export function validarEdicionConformidad(e: { version?: unknown; kilometraje?: unknown; observaciones?: unknown }): EdicionConformidad {
  const version = Number(e.version);
  if (!Number.isInteger(version)) throw errorActualizacionConformidad('falta la versión de la conformidad, recargue el documento');
  if (e.kilometraje === undefined || e.kilometraje === null || e.kilometraje === '') {
    throw errorActualizacionConformidad('ingrese el kilometraje', 'kilometraje');
  }
  const kilometraje = Number(e.kilometraje);
  if (!Number.isInteger(kilometraje) || kilometraje < 0) {
    throw errorActualizacionConformidad('el kilometraje debe ser un número entero mayor o igual a 0', 'kilometraje');
  }
  const observaciones = typeof e.observaciones === 'string' ? e.observaciones.trim() : '';
  if (observaciones.length > 500) {
    throw errorActualizacionConformidad('las observaciones no pueden superar 500 caracteres', 'observaciones');
  }
  return { version, kilometraje, observaciones: observaciones || null };
}

/** Rango INP-19 / INP-20 de ILA-0076 (fechas AAAA-MM-DD). */
export function validarRangoFechas(desde: unknown, hasta: unknown): { desde: string | null; hasta: string | null } {
  const leer = (v: unknown, campo: string) => {
    if (v === undefined || v === null || v === '') return null;
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) {
      throw new ErrorDominio('RANGO-FECHAS', 'Ingrese una fecha válida.', campo);
    }
    return v;
  };
  const d = leer(desde, 'desde');
  const h = leer(hasta, 'hasta');
  if (d && h && d > h) {
    throw new ErrorDominio('RANGO-FECHAS', 'La fecha de inicio no puede ser posterior a la fecha de fin.', 'desde');
  }
  return { desde: d, hasta: h };
}
