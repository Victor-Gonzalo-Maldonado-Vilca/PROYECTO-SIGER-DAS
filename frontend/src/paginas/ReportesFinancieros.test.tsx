import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import { descargarArchivo, generarPdf } from '@/lib/pdf';
import ReportesFinancieros from './ReportesFinancieros';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/lib/pdf', () => ({ generarPdf: vi.fn(), descargarArchivo: vi.fn() }));
vi.mock('../api/cliente', async (original) => ({
  ...(await original<typeof import('../api/cliente')>()),
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

const MSG_143 = 'La exportación/impresión del reporte se completó correctamente.';
const FILA = { id: 4, codigo: 'RF-0004', desde: '2026-12-01', hasta: '2026-12-31', area: 'Todas', fechaGeneracion: '2026-12-09T10:00:00Z' };

const montar = () => {
  vi.mocked(api.get).mockImplementation(async (ruta: string) => ({ data: ruta === '/reportes' ? [FILA] : [] }));
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ReportesFinancieros />
    </QueryClientProvider>,
  );
};

describe('ReportesFinancieros: encabezado y controles', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('muestra el título como h1 y conserva el control principal', async () => {
    montar();

    const titulo = await screen.findByRole('heading', { level: 1 });
    expect(titulo.textContent).toBe('Reportes financieros');
    expect(screen.getAllByRole('button', { name: 'Generar Reporte' }).length).toBeGreaterThan(0);
  });

  it('el encabezado va en la tipografía del sistema, sin clases heredadas', async () => {
    const { container } = montar();
    await screen.findByRole('heading', { level: 1 });

    expect(container.querySelector('.encabezado, .tarjeta, .busqueda') === null).toBe(true);
  });

  it('las acciones de la fila están en el menú "Acciones de …"', async () => {
    const usuario = userEvent.setup();
    montar();

    expect(screen.queryByRole('button', { name: 'Ver' })).toBeNull();
    await usuario.click(await screen.findByRole('button', { name: 'Acciones de RF-0004' }));

    for (const nombre of ['Ver', 'Imprimir', 'Exportar PDF', 'Eliminar']) {
      expect(await screen.findByRole('menuitem', { name: nombre })).toBeTruthy();
    }
  });

  it('eliminar pide el motivo en una confirmación y avisa con un toast', async () => {
    const { toast } = await import('sonner');
    vi.mocked(api.delete).mockResolvedValue({ data: { mensaje: 'Reporte eliminado.' } });
    const usuario = userEvent.setup();
    montar();

    await usuario.click(await screen.findByRole('button', { name: 'Acciones de RF-0004' }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Eliminar' }));
    await usuario.type(await screen.findByLabelText('Motivo de eliminación'), 'Duplicado');
    await usuario.click(screen.getByRole('button', { name: 'Confirmar Eliminación' }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Reporte eliminado.'));
    expect(api.delete).toHaveBeenCalledWith('/reportes/4', { data: { motivo: 'Duplicado' } });
  });

  it('generar un reporte avisa con un toast', async () => {
    const { toast } = await import('sonner');
    vi.mocked(api.post).mockResolvedValue({ data: { mensaje: 'Reporte generado.', codigoReporte: 'RF-0005', detalle: [], rendimiento: null } });
    const usuario = userEvent.setup();
    montar();

    await usuario.click(await screen.findByRole('button', { name: 'Generar Reporte' }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Reporte generado.'));
  });
});

const COMPLETO = {
  ...FILA,
  tipoPeriodo: 'MENSUAL',
  detalle: [
    { areaId: 1, area: 'Taller', ingresos: 1500, egresos: 400, utilidad: 1100 },
    { areaId: 2, area: 'Tienda', ingresos: 500, egresos: 300, utilidad: 200 },
    { areaId: null, area: 'Gastos generales', ingresos: 0, egresos: 100, utilidad: -100 },
  ],
  rendimiento: null,
};

const montarConDetalle = () => {
  vi.mocked(api.get).mockImplementation(async (ruta: string) => ({
    data: ruta === '/reportes' ? [FILA] : ruta === '/reportes/4' ? COMPLETO : [],
  }));
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ReportesFinancieros />
    </QueryClientProvider>,
  );
};

const abrirMenu = async (usuario: ReturnType<typeof userEvent.setup>, opcion: string) => {
  await usuario.click(await screen.findByRole('button', { name: 'Acciones de RF-0004' }));
  await usuario.click(await screen.findByRole('menuitem', { name: opcion }));
};

describe('ReportesFinancieros: vista interna del reporte', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('Ver abre el documento con logo, número, período, área e indicadores, y Volver regresa', async () => {
    const usuario = userEvent.setup();
    montarConDetalle();

    await abrirMenu(usuario, 'Ver');

    const documento = await screen.findByRole('article', { name: 'Reporte financiero RF-0004' });
    expect(documento.textContent).toContain('SIGER');
    expect(documento.textContent).toContain('RF-0004');
    expect(documento.textContent).toContain('01/12/2026 – 31/12/2026');
    expect(documento.textContent).toContain('Mensual');
    expect(documento.textContent).toContain('Todas');
    expect(screen.getByText('Ingresos totales').nextElementSibling?.textContent).toBe('S/ 2,000.00');
    expect(screen.getByText('Egresos totales').nextElementSibling?.textContent).toBe('S/ 800.00');
    expect(screen.getByText('Utilidad del período').nextElementSibling?.textContent).toBe('S/ 1,200.00');
    expect(screen.queryByRole('heading', { name: 'Historial de reportes' })).toBeNull();

    await usuario.click(screen.getByRole('button', { name: 'Volver a reportes' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Reportes financieros' })).toBeTruthy();
  });

  it('Imprimir abre la impresión del navegador sin preguntar, sin registrar y sin mensaje (S30)', async () => {
    const { toast } = await import('sonner');
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {});
    const usuario = userEvent.setup();
    montarConDetalle();

    await abrirMenu(usuario, 'Ver');
    await screen.findByRole('article', { name: 'Reporte financiero RF-0004' });
    await usuario.click(screen.getByRole('button', { name: 'Imprimir' }));

    await waitFor(() => expect(imprimir).toHaveBeenCalledOnce());
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(api.post).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('Exportar PDF genera el PDF de la hoja, registra la exportación, descarga el archivo y solo entonces muestra MSG-143', async () => {
    const { toast } = await import('sonner');
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {});
    const archivo = new Blob(['%PDF'], { type: 'application/pdf' });
    vi.mocked(generarPdf).mockImplementation(async () => {
      expect(api.post).not.toHaveBeenCalled();
      return archivo;
    });
    vi.mocked(api.post).mockResolvedValue({ data: { mensaje: MSG_143, nombreArchivo: 'RF-0004.pdf', contenido: '' } });
    vi.mocked(descargarArchivo).mockImplementation(() => expect(toast.success).not.toHaveBeenCalled());
    const usuario = userEvent.setup();
    montarConDetalle();

    await abrirMenu(usuario, 'Ver');
    const hoja = await screen.findByRole('article', { name: 'Reporte financiero RF-0004' });
    await usuario.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(MSG_143));
    expect(generarPdf).toHaveBeenCalledExactlyOnceWith(hoja);
    expect(api.post).toHaveBeenCalledExactlyOnceWith('/reportes/4/pdf');
    expect(descargarArchivo).toHaveBeenCalledExactlyOnceWith(archivo, 'RF-0004.pdf');
    expect(imprimir).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('si el PDF no se puede generar, no se registra, no se descarga y se muestra el error', async () => {
    const { toast } = await import('sonner');
    vi.mocked(generarPdf).mockRejectedValue(new Error('canvas'));
    const usuario = userEvent.setup();
    montarConDetalle();

    await abrirMenu(usuario, 'Ver');
    await screen.findByRole('article', { name: 'Reporte financiero RF-0004' });
    await usuario.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    expect(await screen.findByText('No se pudo generar el PDF. Inténtalo de nuevo.')).toBeTruthy();
    expect(api.post).not.toHaveBeenCalled();
    expect(descargarArchivo).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('si el registro de la exportación falla, no se descarga y se muestra el error del servidor', async () => {
    const { toast } = await import('sonner');
    vi.mocked(generarPdf).mockResolvedValue(new Blob(['%PDF']));
    const respuesta = { status: 404, data: { mensaje: 'Reporte no encontrado.' } };
    vi.mocked(api.post).mockRejectedValue(new AxiosError('404', 'ERR_BAD_REQUEST', undefined, undefined, respuesta as never));
    const usuario = userEvent.setup();
    montarConDetalle();

    await abrirMenu(usuario, 'Ver');
    await screen.findByRole('article', { name: 'Reporte financiero RF-0004' });
    await usuario.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    await waitFor(() => expect(api.post).toHaveBeenCalledOnce());
    expect(await screen.findByText('Reporte no encontrado.')).toBeTruthy();
    expect(descargarArchivo).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('Imprimir desde el menú de la fila abre primero la vista y luego imprime, sin preguntar', async () => {
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {});
    const usuario = userEvent.setup();
    montarConDetalle();

    await abrirMenu(usuario, 'Imprimir');

    await waitFor(() => expect(imprimir).toHaveBeenCalledOnce());
    expect(await screen.findByRole('article', { name: 'Reporte financiero RF-0004' })).toBeTruthy();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('Exportar PDF desde el menú de la fila abre la vista y descarga el PDF', async () => {
    const { toast } = await import('sonner');
    vi.mocked(generarPdf).mockResolvedValue(new Blob(['%PDF']));
    vi.mocked(api.post).mockResolvedValue({ data: { mensaje: MSG_143, nombreArchivo: 'RF-0004.pdf', contenido: '' } });
    const usuario = userEvent.setup();
    montarConDetalle();

    await abrirMenu(usuario, 'Exportar PDF');

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(MSG_143));
    expect(api.post).toHaveBeenCalledExactlyOnceWith('/reportes/4/pdf');
    expect(descargarArchivo).toHaveBeenCalledOnce();
    expect(await screen.findByRole('article', { name: 'Reporte financiero RF-0004' })).toBeTruthy();
  });
});
