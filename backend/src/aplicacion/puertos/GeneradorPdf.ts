import type { FilaReporte } from '../../dominio/finanzas/ReporteFinanciero';
import type { IngresoMecanico } from '../../dominio/finanzas/repositorios';

export interface ReporteExportable {
  codigo: string;
  area: string;
  desde: string;
  hasta: string;
  detalle: FilaReporte[];
  /** null cuando el área del reporte no muestra TBL-38. */
  rendimiento: IngresoMecanico[] | null;
}

export interface GeneradorPdf {
  generar(reporte: ReporteExportable): Buffer;
}
