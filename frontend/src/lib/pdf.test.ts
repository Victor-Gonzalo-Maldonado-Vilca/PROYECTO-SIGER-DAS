import { beforeEach, describe, expect, it, vi } from 'vitest';
import { calcularCortes, generarPdf } from './pdf';

const pdf = vi.hoisted(() => ({ addImage: vi.fn(), addPage: vi.fn(), output: vi.fn(() => new Blob(['%PDF'], { type: 'application/pdf' })) }));
const captura = vi.hoisted(() => ({ ancho: 1900, alto: 5000 }));

vi.mock('jspdf', () => ({
  jsPDF: vi.fn(function () {
    return pdf;
  }),
}));
vi.mock('html2canvas-pro', () => ({
  default: vi.fn(async () => ({ width: captura.ancho, height: captura.alto })),
}));

// S30: el PDF se arma en páginas A4 sin partir filas ni bloques.
describe('calcularCortes', () => {
  it('devuelve una sola página cuando el contenido cabe', () => {
    expect(calcularCortes(800, 1000, [200, 500, 800])).toEqual([0, 800]);
  });

  it('corta en el último límite que cabe en cada página', () => {
    expect(calcularCortes(2500, 1000, [300, 900, 1200, 1900, 2100, 2500])).toEqual([0, 900, 1900, 2500]);
  });

  it('no deja una página final solo con el margen inferior de la hoja', () => {
    expect(calcularCortes(2050, 1000, [900, 1850])).toEqual([0, 900, 1900]);
  });

  it('corta a la altura de la página si ningún bloque cabe entero', () => {
    expect(calcularCortes(2500, 1000, [2500])).toEqual([0, 1000, 2000, 2500]);
  });
});

describe('generarPdf', () => {
  beforeEach(() => {
    pdf.addImage.mockClear();
    pdf.addPage.mockClear();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect: vi.fn(), drawImage: vi.fn() } as never);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,');
  });

  it('agrega una imagen por página A4 y devuelve un Blob PDF', async () => {
    // A 1900 px de ancho por 190 mm útiles, una página de 277 mm mide 2770 px: 5000 px son dos páginas.
    const blob = await generarPdf(document.createElement('article'));

    expect(blob.type).toBe('application/pdf');
    expect(pdf.addImage).toHaveBeenCalledTimes(2);
    expect(pdf.addPage).toHaveBeenCalledTimes(1);
  });
});
