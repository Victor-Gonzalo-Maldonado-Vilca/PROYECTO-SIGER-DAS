import type { GeneradorPdf, ReporteExportable } from '../../aplicacion/puertos/GeneradorPdf';

// PDF 1.4 mínimo con las fuentes estándar: evita sumar una dependencia (ILA-0061).
const ANCHO = 595;
const ALTO = 842;
const MARGEN = 50;

const dia = (fecha: string) => fecha.split('-').reverse().join('/');
const soles = (n: number) => `S/ ${n.toFixed(2)}`;
// Se suma en céntimos para no arrastrar error de coma flotante.
const sumar = (valores: number[]) => valores.reduce((s, v) => s + Math.round(v * 100), 0) / 100;

// WinAnsi cubre las tildes y la ñ; lo que quede fuera de Latin-1 se sustituye.
const literal = (t: string) =>
  t
    .replace(/[–—]/g, '-')
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[“”„‟]/g, '"')
    .replace(/[^\x20-\x7e\xa0-\xff]/g, '?')
    .replace(/[\\()]/g, '\\$&');

// Cota superior del ancho en Helvetica, sin cargar las métricas de la fuente.
const ancho = (t: string, tam: number) =>
  [...t].reduce((s, c) => s + (/[WMm@%]/.test(c) ? 0.95 : /[A-ZÀ-Þw]/.test(c) ? 0.75 : 0.56), 0) * tam;

// Parte por palabras; una palabra más ancha que la columna se divide.
function partir(t: string, maximo: number, tam: number): string[] {
  const lineas: string[] = [];
  let linea = '';
  for (const palabra of t.split(' ')) {
    const junta = linea ? `${linea} ${palabra}` : palabra;
    if (ancho(junta, tam) <= maximo) {
      linea = junta;
      continue;
    }
    if (linea) lineas.push(linea);
    linea = '';
    for (const c of palabra) {
      if (linea && ancho(linea + c, tam) > maximo) {
        lineas.push(linea);
        linea = '';
      }
      linea += c;
    }
  }
  return [...lineas, linea];
}

class Documento {
  readonly paginas: string[] = [];
  private actual: string[] = [];
  private y = ALTO - MARGEN;

  /** Reserva alto en la página actual o abre otra; devuelve la línea base. */
  avanzar(alto: number): number {
    if (this.y - alto < MARGEN) this.cerrarPagina();
    this.y -= alto;
    return this.y;
  }

  texto(t: string, x: number, y: number, tam = 10, negrita = false) {
    this.actual.push(`BT /${negrita ? 'F2' : 'F1'} ${tam} Tf ${x} ${y} Td (${literal(t)}) Tj ET`);
  }

  barra(x: number, y: number, ancho: number) {
    this.actual.push(`0.2 0.4 0.7 rg ${x} ${y} ${ancho.toFixed(1)} 9 re f 0 g`);
  }

  titulo(t: string) {
    this.texto(t, MARGEN, this.avanzar(32), 12, true);
  }

  fila(celdas: string[], columnas: number[], negrita = false, encabezado?: string[]) {
    // Solo las tablas se parten, para no invadir la columna siguiente.
    const partes = celdas.map((celda, i) =>
      celdas.length > 1 ? partir(celda, (columnas[i + 1] ?? ANCHO - MARGEN) - columnas[i] - 6, 10) : [celda],
    );
    const alto = 16 + 12 * (Math.max(...partes.map((p) => p.length)) - 1);
    if (encabezado && this.y - alto < MARGEN) {
      this.cerrarPagina();
      this.fila(encabezado, columnas, true);
    }
    const base = this.avanzar(alto) + alto - 16;
    partes.forEach((lineas, i) => lineas.forEach((linea, j) => this.texto(linea, columnas[i], base - 12 * j, 10, negrita)));
  }

  cerrarPagina() {
    this.paginas.push(this.actual.join('\n'));
    this.actual = [];
    this.y = ALTO - MARGEN;
  }
}

function dibujar(r: ReporteExportable): string[] {
  const doc = new Documento();
  doc.texto(`Reporte financiero ${r.codigo}`, MARGEN, doc.avanzar(18), 16, true);
  doc.texto(`Período ${dia(r.desde)} - ${dia(r.hasta)} · ${r.area}`, MARGEN, doc.avanzar(18));

  const columnas = [MARGEN, 270, 360, 450];
  doc.titulo('Resumen por área');
  const resumen = ['Área', 'Ingresos', 'Egresos', 'Utilidad'];
  doc.fila(resumen, columnas, true);
  for (const f of r.detalle) doc.fila([f.area, soles(f.ingresos), soles(f.egresos), soles(f.utilidad)], columnas, false, resumen);
  const total = (campo: 'ingresos' | 'egresos' | 'utilidad') => soles(sumar(r.detalle.map((f) => f[campo])));
  doc.fila(['Total', total('ingresos'), total('egresos'), total('utilidad')], columnas, true, resumen);

  doc.titulo('Comparativo de ingresos por área');
  const areas = r.detalle.filter((f) => f.areaId !== null);
  const maximo = Math.max(0, ...areas.map((f) => f.ingresos));
  if (maximo === 0) {
    doc.fila(['No hay ingresos en el período del reporte.'], [MARGEN]);
  } else {
    for (const f of areas) {
      const y = doc.avanzar(18);
      doc.texto(f.area.slice(0, 40), MARGEN, y);
      doc.barra(270, y - 1, (f.ingresos / maximo) * 180);
      doc.texto(soles(f.ingresos), 460, y);
    }
  }

  if (r.rendimiento) {
    doc.titulo('Rendimiento por mecánico');
    if (r.rendimiento.length === 0) {
      doc.fila(['No hay ingresos de taller en el período.'], [MARGEN]);
    } else {
      const col = [MARGEN, 300, 450];
      const encabezado = ['Mecánico', 'Servicios atendidos', 'Monto'];
      doc.fila(encabezado, col, true);
      for (const m of r.rendimiento) doc.fila([m.mecanico, String(m.servicios), soles(m.total)], col, false, encabezado);
    }
  }
  doc.cerrarPagina();
  return doc.paginas;
}

// Objetos 1-4 fijos (catálogo, árbol y fuentes); después, un par página/contenido por hoja.
function ensamblar(paginas: string[]): Buffer {
  const fuente = (nombre: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${nombre} /Encoding /WinAnsiEncoding >>`;
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${paginas.map((_, i) => `${5 + i * 2} 0 R`).join(' ')}] /Count ${paginas.length} >>`,
    fuente('Helvetica'),
    fuente('Helvetica-Bold'),
  ];
  paginas.forEach((contenido, i) => {
    objetos.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ANCHO} ${ALTO}] ` +
        `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`,
      `<< /Length ${Buffer.byteLength(contenido, 'latin1')} >>\nstream\n${contenido}\nendstream`,
    );
  });

  let pdf = '%PDF-1.4\n';
  const posiciones = objetos.map((objeto, i) => {
    const posicion = Buffer.byteLength(pdf, 'latin1');
    pdf += `${i + 1} 0 obj\n${objeto}\nendobj\n`;
    return posicion;
  });
  const xref = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  pdf += posiciones.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}

export class GeneradorPdfReporte implements GeneradorPdf {
  generar(reporte: ReporteExportable): Buffer {
    return ensamblar(dibujar(reporte));
  }
}
