import type { GeneradorPdf, ReporteExportable } from '../../aplicacion/puertos/GeneradorPdf';

// PDF 1.4 mínimo con las fuentes estándar: evita sumar una dependencia (ILA-0061).
const ANCHO = 595;
const ALTO = 842;
const MARGEN = 50;

const dia = (fecha: string) => fecha.split('-').reverse().join('/');
const soles = (v: number) => `S/ ${v.toFixed(2)}`;
const ANCHO_BLANCO = [1, 1, 1] as const;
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

type Color = readonly [number, number, number];

// D23: misma paleta que la interfaz (index.css).
const MARINO: Color = [0.09, 0.231, 0.369];
const TEXTO: Color = [0.106, 0.157, 0.22];
const ATENUADO: Color = [0.369, 0.427, 0.518];
const BORDE: Color = [0.863, 0.894, 0.925];
const MUTED: Color = [0.929, 0.949, 0.965];
const FONDO: Color = [0.961, 0.973, 0.98];
const EXITO: Color = [0.129, 0.525, 0.42];
const PELIGRO: Color = [0.78, 0.275, 0.275];

const rg = ([r, g, b]: Color) => `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg`;
const RG = ([r, g, b]: Color) => `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG`;
const n = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
const tonoUtilidad = (v: number): Color => (v < 0 ? PELIGRO : v > 0 ? EXITO : TEXTO);

// Anchos reales de Helvetica (milésimas de em) para alinear importes a la derecha.
const METRICA: Record<string, number> = { ' ': 278, '.': 278, ',': 278, '/': 278, '-': 333, '%': 889, S: 667 };
const anchoCifra = (t: string, tam: number, negrita = false) =>
  ([...t].reduce((s, c) => s + (/\d/.test(c) ? 556 : (METRICA[c] ?? 556)), 0) * tam * (negrita ? 1.02 : 1)) / 1000;

const DERECHA = ANCHO - MARGEN;
const PIE = 56;

interface OpcionesFila {
  negrita?: boolean;
  encabezado?: string[];
  derecha?: boolean[];
  colores?: (Color | undefined)[];
  fondo?: Color;
  tam?: number;
}

class Documento {
  readonly paginas: string[][] = [];
  private actual: string[] = [];
  private y = ALTO - MARGEN;
  private ultimoEncabezado?: { celdas: string[]; columnas: number[]; derecha?: boolean[] };

  /** Reserva alto en la página actual o abre otra; devuelve la línea base. */
  avanzar(alto: number): number {
    if (this.y - alto < PIE) this.cerrarPagina();
    this.y -= alto;
    return this.y;
  }

  get libre() {
    return this.y - PIE;
  }

  texto(t: string, x: number, y: number, tam = 10, negrita = false, color: Color = TEXTO) {
    this.actual.push(`${rg(color)} BT /${negrita ? 'F2' : 'F1'} ${tam} Tf ${n(x)} ${n(y)} Td (${literal(t)}) Tj ET`);
  }

  textoDerecha(t: string, derecha: number, y: number, tam = 10, negrita = false, color: Color = TEXTO) {
    this.texto(t, derecha - anchoCifra(t, tam, negrita), y, tam, negrita, color);
  }

  rect(x: number, y: number, ancho: number, alto: number, relleno: Color) {
    this.actual.push(`${rg(relleno)} ${n(x)} ${n(y)} ${n(ancho)} ${n(alto)} re f`);
  }

  marco(x: number, y: number, ancho: number, alto: number, relleno: Color, borde: Color) {
    this.actual.push(`${rg(relleno)} ${RG(borde)} 0.6 w ${n(x)} ${n(y)} ${n(ancho)} ${n(alto)} re B`);
  }

  linea(x1: number, y: number, x2: number, color: Color = BORDE, grosor = 0.6) {
    this.actual.push(`${RG(color)} ${grosor} w ${n(x1)} ${n(y)} m ${n(x2)} ${n(y)} l S`);
  }

  // Marca de SIGER: tres capas apiladas (el icono Layers3 de la interfaz), en azul marino.
  marca(x: number, y: number) {
    const capa = (dy: number, relleno: boolean) =>
      `${n(x)} ${n(y + 6 + dy)} m ${n(x + 9)} ${n(y + 10.5 + dy)} l ${n(x + 18)} ${n(y + 6 + dy)} l ${n(x + 9)} ${n(y + 1.5 + dy)} l h ${relleno ? 'B' : 'S'}`;
    this.actual.push(`${rg(MARINO)} ${RG(MARINO)} 1.4 w 1 j ${capa(-3, false)} ${capa(0, false)} ${capa(3, true)}`);
  }

  titulo(t: string) {
    if (this.libre < 90) this.cerrarPagina();
    this.texto(t, MARGEN, this.avanzar(34), 12, true, MARINO);
    this.avanzar(8);
  }

  fila(celdas: string[], columnas: number[], o: OpcionesFila = {}) {
    const tam = o.tam ?? 10;
    if (o.negrita && o.encabezado === undefined && o.fondo === MUTED) this.ultimoEncabezado = { celdas, columnas, derecha: o.derecha };
    // Solo las tablas se parten, para no invadir la columna siguiente.
    const partes = celdas.map((celda, i) =>
      celdas.length > 1 && !o.derecha?.[i] ? partir(celda, (columnas[i + 1] ?? DERECHA) - columnas[i] - 6, tam) : [celda],
    );
    const lineas = Math.max(...partes.map((p) => p.length));
    const alto = 20 + 12 * (lineas - 1);
    if (o.encabezado && this.y - alto < PIE) {
      this.cerrarPagina();
      this.encabezadoTabla(o.encabezado, columnas, o.derecha);
    }
    const abajo = this.avanzar(alto);
    if (o.fondo) this.rect(MARGEN - 8, abajo, DERECHA - MARGEN + 16, alto, o.fondo);
    else if (celdas.length > 1) this.linea(MARGEN - 8, abajo, DERECHA + 8);
    const base = abajo + alto - 14;
    partes.forEach((ls, i) => {
      const color = o.colores?.[i] ?? (o.fondo === MUTED && o.negrita ? ATENUADO : TEXTO);
      // La última columna derecha llega al margen; las demás, al inicio de la siguiente.
      const tope = (columnas[i + 1] ?? DERECHA + 8) - 8;
      ls.forEach((l, j) =>
        o.derecha?.[i]
          ? this.textoDerecha(l, tope, base - 12 * j, tam, o.negrita, color)
          : this.texto(l, columnas[i], base - 12 * j, tam, o.negrita, color),
      );
    });
  }

  encabezadoTabla(celdas: string[], columnas: number[], derecha?: boolean[]) {
    this.fila(celdas, columnas, { negrita: true, fondo: MUTED, derecha, tam: 9 });
  }

  cerrarPagina() {
    this.paginas.push(this.actual);
    this.actual = [];
    this.y = ALTO - MARGEN;
  }

  // El pie se dibuja al final, cuando ya se sabe cuántas páginas hay.
  terminar(): string[] {
    if (this.actual.length) this.cerrarPagina();
    return this.paginas.map((p, i) => {
      const pie = new Documento();
      pie.linea(MARGEN, 40, DERECHA);
      pie.texto('SIGER - Sistema Integral de Gestión Rider', MARGEN, 28, 8, false, ATENUADO);
      pie.textoDerecha(`Página ${i + 1} de ${this.paginas.length}`, DERECHA, 28, 8, false, ATENUADO);
      return [...p, ...pie.actual].join('\n');
    });
  }
}

function dibujar(r: ReporteExportable): string[] {
  const doc = new Documento();
  const total = (campo: 'ingresos' | 'egresos' | 'utilidad') => sumar(r.detalle.map((f) => f[campo]));
  const [ingresos, egresos, utilidad] = [total('ingresos'), total('egresos'), total('utilidad')];

  // Encabezado: marca a la izquierda y recuadro con el tipo de documento a la derecha.
  const arriba = ALTO - MARGEN;
  doc.marca(MARGEN, arriba - 18);
  doc.texto('SIGER', MARGEN + 26, arriba - 10, 14, true, MARINO);
  doc.texto('Sistema Integral de Gestión Rider', MARGEN + 26, arriba - 22, 8, false, ATENUADO);
  doc.marco(DERECHA - 150, arriba - 34, 150, 38, ANCHO_BLANCO, BORDE);
  doc.textoDerecha(r.codigo, DERECHA - 12, arriba - 25, 12, true, MARINO);
  doc.texto('Código', DERECHA - 138, arriba - 10, 8, false, ATENUADO);
  doc.avanzar(52);
  doc.linea(MARGEN, doc.avanzar(0), DERECHA);

  doc.texto(`Reporte financiero ${r.codigo}`, MARGEN, doc.avanzar(34), 18, true, TEXTO);
  const meta = doc.avanzar(30);
  doc.texto('Período', MARGEN, meta + 12, 8, false, ATENUADO);
  doc.texto(`${dia(r.desde)} - ${dia(r.hasta)}`, MARGEN, meta, 10);
  doc.texto('Área de negocio', 300, meta + 12, 8, false, ATENUADO);
  doc.texto(r.area, 300, meta, 10);

  // Cifras resumen, como en la vista: tres casillas con borde fino.
  const alto = 52;
  const abajo = doc.avanzar(alto + 18);
  const casilla = (DERECHA - MARGEN) / 3;
  const margen = ingresos === 0 ? null : Math.round((utilidad / ingresos) * 100);
  [
    ['Ingresos', ingresos, TEXTO, null],
    ['Egresos', egresos, TEXTO, null],
    ['Utilidad', utilidad, tonoUtilidad(utilidad), margen === null ? null : `Margen de ${margen} %`],
  ].forEach(([etiqueta, valor, color, nota], i) => {
    const x = MARGEN + casilla * i;
    doc.marco(x, abajo, casilla, alto, FONDO, BORDE);
    doc.texto(etiqueta as string, x + 12, abajo + alto - 16, 8, false, ATENUADO);
    doc.texto(soles(valor as number), x + 12, abajo + alto - 34, 14, true, color as Color);
    if (nota) doc.texto(nota as string, x + 12, abajo + 8, 7, false, ATENUADO);
  });

  const columnas = [MARGEN, 270, 360, 450];
  const derecha = [false, true, true, true];
  doc.titulo('Resumen por área');
  const resumen = ['Área', 'Ingresos', 'Egresos', 'Utilidad'];
  doc.encabezadoTabla(resumen, columnas, derecha);
  for (const f of r.detalle) {
    doc.fila([f.area, soles(f.ingresos), soles(f.egresos), soles(f.utilidad)], columnas, {
      encabezado: resumen,
      derecha,
      colores: [undefined, undefined, undefined, tonoUtilidad(f.utilidad)],
    });
  }
  doc.fila(['Total', soles(ingresos), soles(egresos), soles(utilidad)], columnas, {
    negrita: true,
    encabezado: resumen,
    derecha,
    fondo: FONDO,
    colores: [undefined, undefined, undefined, tonoUtilidad(utilidad)],
  });

  doc.titulo('Comparativo de ingresos por área');
  const areas = r.detalle.filter((f) => f.areaId !== null);
  if (ingresos <= 0) {
    doc.fila(['No hay ingresos en el período del reporte.'], [MARGEN], { colores: [ATENUADO] });
  } else {
    for (const f of areas) {
      const y = doc.avanzar(22);
      const parte = Math.max(0, f.ingresos / ingresos);
      doc.texto(f.area.slice(0, 40), MARGEN, y, 10);
      doc.rect(230, y - 1, 200, 8, MUTED);
      if (parte > 0) doc.rect(230, y - 1, 200 * parte, 8, MARINO);
      doc.textoDerecha(`${soles(f.ingresos)} (${Math.round(parte * 100)} %)`, DERECHA, y, 9, false, ATENUADO);
    }
  }

  if (r.rendimiento) {
    doc.titulo('Rendimiento por mecánico');
    if (r.rendimiento.length === 0) {
      doc.fila(['No hay ingresos de taller en el período.'], [MARGEN], { colores: [ATENUADO] });
    } else {
      const col = [MARGEN, 300, 450];
      const der = [false, true, true];
      const encabezado = ['Mecánico', 'Servicios atendidos', 'Monto'];
      doc.encabezadoTabla(encabezado, col, der);
      for (const m of r.rendimiento) doc.fila([m.mecanico, String(m.servicios), soles(m.total)], col, { encabezado, derecha: der });
    }
  }
  return doc.terminar();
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
