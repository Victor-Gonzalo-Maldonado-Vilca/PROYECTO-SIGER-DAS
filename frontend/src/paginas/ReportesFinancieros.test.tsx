// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import type { FilaReporte, ReporteCompleto } from '../tipos';
import ReportesFinancieros from './ReportesFinancieros';

// D22: «Ver» abre el reporte en una vista propia, no debajo del listado.

const fila: FilaReporte = {
  id: 7, codigo: 'RF-2026-0007', tipoPeriodo: 'MENSUAL', desde: '2026-11-01', hasta: '2026-11-30',
  area: 'Todas las áreas', fechaGeneracion: '2026-12-01T10:00:00',
};
const completo: ReporteCompleto = {
  ...fila,
  detalle: [{ areaId: 1, area: 'Taller', ingresos: 1000, egresos: 400, utilidad: 600 }],
  rendimiento: null,
};

const respuesta = (data: unknown) => ({ data }) as AxiosResponse;

describe('ReportesFinancieros: vista del reporte', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockImplementation(async (url: string) =>
      respuesta(url === '/reportes' ? [fila] : url === '/reportes/7' ? completo : []),
    );
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('al pulsar «Ver» reemplaza la pantalla por el reporte y «Volver a reportes» regresa', async () => {
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ReportesFinancieros />
      </QueryClientProvider>,
    );
    const menu = await screen.findByRole('button', { name: /Acciones de RF-2026-0007/ });
    await waitFor(() => expect(vi.mocked(api.get)).toHaveBeenCalledWith('/ingresos/areas'));
    await act(async () => {});
    fireEvent.pointerDown(screen.getByRole('button', { name: /Acciones de RF-2026-0007/ }) ?? menu, { button: 0, ctrlKey: false });
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Ver' }));

    expect(await screen.findByRole('article', { name: 'Reporte financiero RF-2026-0007' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Generar Reporte' })).toBeNull();
    expect(screen.queryByText('Historial de reportes')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Volver a reportes' }));
    expect(await screen.findByText('Historial de reportes')).toBeDefined();
    expect(screen.queryByRole('article')).toBeNull();
  });
});
