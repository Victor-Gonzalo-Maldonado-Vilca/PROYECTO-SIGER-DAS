import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import ReportesFinancieros from './ReportesFinancieros';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('../api/cliente', async (original) => ({
  ...(await original<typeof import('../api/cliente')>()),
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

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
