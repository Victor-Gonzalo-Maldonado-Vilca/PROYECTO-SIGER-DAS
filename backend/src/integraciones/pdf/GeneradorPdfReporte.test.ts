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

  // D23: el PDF sigue la vista del reporte (marca, cifras resumen, colores de la paleta y pie).
  it('dibuja la marca, las cifras resumen y el pie con el número de página', () => {
    const pdf = texto(reporte);
    for (const t of ['(SIGER)', '(Sistema Integral de Gesti\xf3n Rider)', '(Ingresos)', '(Egresos)', '(Utilidad)', '(P\xe1gina 1 de 1)']) {
      expect(pdf).toContain(t);
    }
    // Azul marino de la marca y fondo del encabezado de tabla.
    expect(pdf).toContain('0.090 0.231 0.369 rg');
    expect(pdf).toMatch(/0\.929 0\.949 0\.965 rg [\d.]+ [\d.]+ [\d.]+ [\d.]+ re f/);
  });

  it('pinta la utilidad negativa en rojo y la positiva en verde', () => {
    const pdf = texto(reporte);
    expect(pdf).toMatch(/0\.780 0\.275 0\.275 rg BT [^\n]*\(S\/ -2440\.00\) Tj/);
    expect(pdf).toMatch(/0\.129 0\.525 0\.420 rg BT [^\n]*\(S\/ 360\.00\) Tj/);
  });

  it('no recorta los avisos de una sola columna', () => {
    const sinIngresos = reporte.detalle.map((f) => ({ ...f, ingresos: 0 }));
    expect(texto({ ...reporte, detalle: sinIngresos })).toContain('No hay ingresos en el período del reporte.');
  });

  const conMecanicos = (nombres: string[]) =>
    texto({ ...reporte, rendimiento: nombres.map((mecanico, i) => ({ empleadoId: i, mecanico, servicios: 1, total: 1 })) });
  const columnaMecanico = (pdf: string) => [...pdf.matchAll(/ 50 \d+ Td \((.*)\) Tj/g)].map((m) => m[1]);

  it('parte en líneas los nombres largos sin cortarlos ni invadir la columna siguiente', () => {
    const largo = 'Maximiliano Wenceslao Fernández de la Torre Villanueva Quispe';
    const sinEspacios = 'W'.repeat(70);
    const lineas = columnaMecanico(conMecanicos([largo, sinEspacios]));
    expect(lineas.join(' ')).toContain(largo);
    expect(lineas.join('')).toContain(sinEspacios);
    // 250 pt de columna: no entran más de 27 «W» de Helvetica de 10 pt.
    expect(Math.max(...lineas.filter((l) => l.startsWith('W')).map((l) => l.length))).toBeLessThanOrEqual(27);
  });

  it('escribe las comillas tipográficas como comillas simples y dobles', () => {
    expect(conMecanicos(['José “Pepe” O’Brien ‘Jr’'])).toContain(`José "Pepe" O'Brien 'Jr'`);
  });

  it('repite el encabezado de la tabla en las páginas siguientes', () => {
    const pdf = conMecanicos(Array.from({ length: 80 }, (_, i) => `Mec-${i}`));
    const conFilas = pdf.split('\nstream\n').slice(1).filter((p) => p.includes('(Mec-'));
    expect(conFilas.length).toBeGreaterThan(1);
    for (const pagina of conFilas) expect(pagina).toContain('(Servicios atendidos)');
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
