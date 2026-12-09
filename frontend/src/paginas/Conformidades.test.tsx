import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import Conformidades from './Conformidades';

describe('Conformidades', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      const data = url === '/conformidades' ? { total: 0, filas: [] } : [];
      return { data } as unknown as AxiosResponse;
    });
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('abre con el título de la página, el formulario y el historial como sección', async () => {
    const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={cliente}>
        <Conformidades />
      </QueryClientProvider>,
    );

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Conformidad de servicio');
    expect(screen.getByLabelText(/Orden de servicio/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Guardar' }).getAttribute('type')).toBe('submit');
    expect(screen.getByRole('heading', { level: 2, name: 'Historial de conformidades' })).toBeTruthy();
    await screen.findByText(/Total de registros encontrados: 0/);
  });
});
