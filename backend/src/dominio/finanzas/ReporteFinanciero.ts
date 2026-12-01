import { ErrorDominio } from '../compartido/errores';
import { esFechaValida } from './fechas';
import { AREA_TALLER } from './Ingreso';
import type { IngresoMecanico } from './repositorios';

// MOD-09 Reporte financiero (EDU-0015, ILA-0060); textos literales de la ILA.

export type TipoPeriodo = 'SEMANAL' | 'MENSUAL';

export interface DatosReporte {
  tipoPeriodo: TipoPeriodo;
  desde: string;
  hasta: string;
  /** null es «Todas las áreas». */
  areaId: number | null;
}

/** Montos de un área; areaId null son las filas «Gastos generales» y «Planilla». */
export interface DetalleReporte {
  areaId: number | null;
  area: string;
  ingresos: number;
  egresos: number;
}

export interface FilaReporte extends DetalleReporte {
  utilidad: number;
}

/** TBL-38 solo acompaña a «Todas las áreas» (null) y al taller. */
export const muestraRendimiento = (area: string | null) => area === null || area === AREA_TALLER;

/** Repositorio transaccional de Tab_REP y Tab_DRA. */
export interface RepositorioReportes {
  desglosar(desde: string, hasta: string, areaId: number | null): Promise<DetalleReporte[]>;
  /** TBL-38 del período; se copia con el reporte. */
  rendimiento(desde: string, hasta: string): Promise<IngresoMecanico[]>;
  registrar(
    datos: DatosReporte,
    usuarioId: number,
    detalle: FilaReporte[],
    rendimiento: IngresoMecanico[],
  ): Promise<{ id: number; codigo: string }>;
  /** Lee el reporte bloqueándolo (FOR UPDATE) hasta el COMMIT. */
  bloquear(reporteId: number): Promise<ReporteBloqueado | null>;
  marcarExportacion(reporteId: number): Promise<void>;
  /** Borra Tab_DRA, la copia de TBL-38 y luego Tab_REP. */
  eliminar(reporteId: number): Promise<void>;
}

export const errorReporte = (mensaje: string, campo: string) => new ErrorDominio('VAL-REPORTE', mensaje, campo);

export const errorAreaReporte = () => errorReporte('El área seleccionada no existe.', 'areaId');

const texto = (v: unknown) => (v == null ? '' : String(v).trim());

export const errorRangoReporte = () =>
  new ErrorDominio(
    'MSG-140',
    'El rango de fechas seleccionado no es válido. Verifique que la fecha de inicio sea anterior o igual a la fecha de fin.',
    'desde',
  );

/** ILA-0060 paso 7: rango completo y ordenado. */
export function validarReporte(entrada: Record<string, unknown>): DatosReporte {
  const desde = texto(entrada.desde);
  const hasta = texto(entrada.hasta);
  if (!esFechaValida(desde) || !esFechaValida(hasta) || desde > hasta) {
    throw errorRangoReporte();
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

export interface ReporteBloqueado {
  id: number;
  codigo: string;
  /** Filas de Tab_DRA; cero significa información incompleta. */
  areas: number;
}

/** Fila de TBL-39. */
export interface FilaReporteGenerado {
  id: number;
  codigo: string;
  tipoPeriodo: TipoPeriodo;
  desde: string;
  hasta: string;
  area: string;
  fechaGeneracion: string;
}

export interface ReporteCompleto extends FilaReporteGenerado {
  detalle: FilaReporte[];
}

export interface ReporteGuardado extends ReporteCompleto {
  /** null en reportes anteriores al script 070. */
  rendimientoGuardado: IngresoMecanico[] | null;
}

/** SEL-31 y SEL-32: código o área, y rango de fechas. */
export interface FiltroReportes {
  texto?: string;
  desde?: string;
  hasta?: string;
}

/** Consultas de solo lectura (ILA-0061). */
export interface ConsultaReportes {
  listar(filtro: FiltroReportes): Promise<FilaReporteGenerado[]>;
  detalle(reporteId: number): Promise<ReporteGuardado | null>;
  rendimiento(desde: string, hasta: string): Promise<IngresoMecanico[]>;
}

export const errorReporteNoDisponible = () =>
  new ErrorDominio(
    'MSG-142',
    'El reporte seleccionado no está disponible o su información está incompleta. Intente con otro reporte.',
  );

export const errorReporteNoEliminable = () =>
  new ErrorDominio(
    'MSG-146',
    'Debe ingresar un motivo válido y el reporte debe existir en el sistema para poder eliminarlo.',
    'motivo',
  );

/** ILA-0063 paso 9: motivo no vacío. */
export function validarMotivoReporte(valor: unknown): string {
  const motivo = texto(valor);
  if (!motivo || motivo.length > 200) throw errorReporteNoEliminable();
  return motivo;
}
