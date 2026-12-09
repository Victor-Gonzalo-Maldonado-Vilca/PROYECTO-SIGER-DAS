// S30: PDF A4 generado en el navegador a partir de la misma hoja que se ve en pantalla (ADR 0010).

const A4 = { ancho: 210, alto: 297 };
const MARGEN = 10;
const UTIL = { ancho: A4.ancho - 2 * MARGEN, alto: A4.alto - 2 * MARGEN };
// Elementos que no deben partirse entre dos páginas.
const BLOQUES = 'header, footer, dl, figure, section, table, tr, h2, h3, p, [data-pdf-bloque]';

// Devuelve los puntos de corte [0, ..., total]: cada página termina en el último límite que cabe en ella.
export function calcularCortes(total: number, alturaPagina: number, limites: number[]): number[] {
  const ordenados = [...new Set(limites)].filter((l) => l > 0 && l <= total).sort((a, b) => a - b);
  const finContenido = ordenados[ordenados.length - 1] ?? total;
  const cortes = [0];
  let inicio = 0;
  while (total - inicio > alturaPagina) {
    const fin = inicio + alturaPagina;
    // Si lo que queda de contenido cabe, se recorta el margen sobrante en vez de abrir otra página.
    if (finContenido <= fin) return [...cortes, fin];
    const seguro = ordenados.filter((l) => l > inicio && l <= fin).pop();
    inicio = seguro ?? fin;
    cortes.push(inicio);
  }
  cortes.push(total);
  return cortes;
}

// Bordes superior e inferior de cada bloque, en píxeles CSS desde el inicio del elemento.
function medirLimites(elemento: HTMLElement): number[] {
  const origen = elemento.getBoundingClientRect().top;
  return [...elemento.querySelectorAll<HTMLElement>(BLOQUES)].flatMap((b) => {
    const r = b.getBoundingClientRect();
    return [r.top - origen, r.bottom - origen];
  });
}

// Solo en la copia capturada: html2canvas separa los dígitos con cifras tabulares y pinta el fondo en las esquinas redondeadas.
function prepararCopia(documento: Document, copia: HTMLElement) {
  const estilo = documento.createElement('style');
  estilo.textContent = '* { font-variant-numeric: normal !important; }';
  documento.head.append(estilo);
  copia.style.borderRadius = '0';
  copia.style.boxShadow = 'none';
}

// Las librerías se cargan bajo demanda para no pesar en el resto de la aplicación.
export async function generarPdf(elemento: HTMLElement): Promise<Blob> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas-pro'), import('jspdf')]);
  const lienzo = await html2canvas(elemento, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false, onclone: prepararCopia });

  const escala = lienzo.height / (elemento.offsetHeight || lienzo.height);
  const pxPorMm = lienzo.width / UTIL.ancho;
  const limites = medirLimites(elemento).map((l) => Math.round(l * escala));
  const cortes = calcularCortes(lienzo.height, Math.floor(UTIL.alto * pxPorMm), limites);

  const documento = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  for (let i = 1; i < cortes.length; i++) {
    const alto = cortes[i] - cortes[i - 1];
    const pagina = document.createElement('canvas');
    pagina.width = lienzo.width;
    pagina.height = alto;
    const ctx = pagina.getContext('2d');
    if (!ctx) throw new Error('No se pudo preparar el PDF.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pagina.width, alto);
    ctx.drawImage(lienzo, 0, cortes[i - 1], lienzo.width, alto, 0, 0, lienzo.width, alto);
    if (i > 1) documento.addPage();
    documento.addImage(pagina.toDataURL('image/jpeg', 0.92), 'JPEG', MARGEN, MARGEN, UTIL.ancho, alto / pxPorMm);
  }
  return documento.output('blob');
}

// Descarga el archivo con un enlace temporal, sin abrir otra pestaña.
export function descargarArchivo(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
