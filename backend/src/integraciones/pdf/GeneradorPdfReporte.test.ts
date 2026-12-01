import { describe, expect, it } from 'vitest';
import type { ReporteExportable } from '../../aplicacion/puertos/GeneradorPdf';
import { GeneradorPdfReporte } from './GeneradorPdfReporte';

const reporte: ReporteExportable = {
  codigo: 'REP-0001',
  area: 'Todas las áreas',
  desde: '2026-11-01',
  hasta: '2026-11-30',
  detalle: [
    { areaId: 1, area: 'Servicio de Taller', ingresos: 360, egresos: 0, utilidad: 360 },
    { areaId: null, area: 'Planilla', ingresos: 0, egresos: 2800, utilidad: -2800 },
  ],
  rendimiento: [{ empleadoId: 5, mecanico: 'José Ñahui (turno A)', servicios: 3, total: 210 }],
};

const texto = (r: ReporteExportable) => new GeneradorPdfReporte().generar(r).toString('latin1');

describe('ILA-0061 PDF del reporte', () => {
  it('incluye áreas, totales, gráfico y rendimiento por mecánico', () => {
    const pdf = texto(reporte);
    expect(pdf.startsWith('%PDF-1.4')).toBe(true);
    expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true);
    for (const t of [
      'Reporte financiero REP-0001',
      '01/11/2026 - 30/11/2026',
      'Servicio de Taller',
      'Planilla',
      'S/ -2440.00',
      'Comparativo de ingresos por área',
      'Rendimiento por mecánico',
      'José Ñahui \\(turno A\\)',
    ]) {
      expect(pdf).toContain(t);
    }
  });

  it('no recorta los avisos de una sola columna', () => {
    const sinIngresos = reporte.detalle.map((f) => ({ ...f, ingresos: 0 }));
    expect(texto({ ...reporte, detalle: sinIngresos })).toContain('No hay ingresos en el período del reporte.');
  });

  it('declara en xref la posición real de cada objeto', () => {
    const pdf = texto(reporte);
    const inicio = Number(/startxref\n(\d+)/.exec(pdf)![1]);
    expect(pdf.slice(inicio, inicio + 4)).toBe('xref');
    const posiciones = [...pdf.slice(inicio).matchAll(/^(\d{10}) 00000 n /gm)].map((m) => Number(m[1]));
    posiciones.forEach((p, i) => expect(pdf.slice(p).startsWith(`${i + 1} 0 obj`)).toBe(true));
  });

  it('reparte en varias páginas y omite el rendimiento cuando no corresponde', () => {
    const muchos = Array.from({ length: 80 }, (_, i) => ({ empleadoId: i, mecanico: `M${i}`, servicios: 1, total: 1 }));
    expect(texto({ ...reporte, rendimiento: muchos })).toMatch(/\/Count [2-9]/);
    expect(texto({ ...reporte, rendimiento: null })).not.toContain('Rendimiento por mecánico');
  });
});
