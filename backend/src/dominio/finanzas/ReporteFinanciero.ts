import { ErrorDominio } from '../compartido/errores';
import { esFechaValida } from './fechas';

// MOD-09 Reporte financiero (EDU-0015, ILA-0060); textos literales de la ILA.

export type TipoPeriodo = 'SEMANAL' | 'MENSUAL';

export interface DatosReporte {
  tipoPeriodo: TipoPeriodo;
  desde: string;
  hasta: string;
  /** null es «Todas las áreas». */
  areaId: number | null;
}

/** Montos de un área; areaId null es la fila «Gastos generales». */
export interface DetalleReporte {
  areaId: number | null;
  area: string;
  ingresos: number;
  egresos: number;
}

export interface FilaReporte extends DetalleReporte {
  utilidad: number;
}

/** Repositorio transaccional de Tab_REP y Tab_DRA. */
export interface RepositorioReportes {
  desglosar(desde: string, hasta: string, areaId: number | null): Promise<DetalleReporte[]>;
  registrar(datos: DatosReporte, usuarioId: number, detalle: FilaReporte[]): Promise<{ id: number; codigo: string }>;
}

export const errorReporte = (mensaje: string, campo: string) => new ErrorDominio('VAL-REPORTE', mensaje, campo);

export const errorAreaReporte = () => errorReporte('El área seleccionada no existe.', 'areaId');

const texto = (v: unknown) => (v == null ? '' : String(v).trim());

/** ILA-0060 paso 7: rango completo y ordenado. */
export function validarReporte(entrada: Record<string, unknown>): DatosReporte {
  const desde = texto(entrada.desde);
  const hasta = texto(entrada.hasta);
  if (!esFechaValida(desde) || !esFechaValida(hasta) || desde > hasta) {
    throw new ErrorDominio(
      'MSG-140',
      'El rango de fechas seleccionado no es válido. Verifique que la fecha de inicio sea anterior o igual a la fecha de fin.',
      'desde',
    );
  }
  const tipoPeriodo = texto(entrada.tipoPeriodo);
  if (tipoPeriodo !== 'SEMANAL' && tipoPeriodo !== 'MENSUAL') {
    throw errorReporte('Debe seleccionar un tipo de período.', 'tipoPeriodo');
  }
  const areaId = texto(entrada.areaId) ? Number(entrada.areaId) : null;
  if (areaId !== null && (!Number.isInteger(areaId) || areaId <= 0)) throw errorAreaReporte();
  return { tipoPeriodo, desde, hasta, areaId };
}

// Se resta en céntimos para no arrastrar error de coma flotante.
export const conUtilidad = (d: DetalleReporte): FilaReporte => ({
  ...d,
  utilidad: (Math.round(d.ingresos * 100) - Math.round(d.egresos * 100)) / 100,
});
