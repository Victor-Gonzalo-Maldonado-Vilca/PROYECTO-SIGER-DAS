import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import HistorialConformidades from './HistorialConformidades';

describe('HistorialConformidades', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { total: 0, filas: [] } } as unknown as AxiosResponse);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('se muestra como sección con el buscador y el total', async () => {
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <HistorialConformidades />
      </QueryClientProvider>,
    );

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Historial de conformidades');
    expect(screen.getByRole('button', { name: 'Buscar' }).getAttribute('type')).toBe('submit');
    await screen.findByText(/Total de registros encontrados: 0/);
  });
});
