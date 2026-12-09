import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import Proveedores from './Proveedores';

// Prueba de humo del rediseño: título de la pantalla y un elemento propio.


describe('Proveedores', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: [] } as unknown as AxiosResponse);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('muestra el título y el botón de alta', async () => {
    const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={cliente}>
        <Proveedores />
      </QueryClientProvider>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Proveedores' })).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Nuevo Proveedor' })).toBeTruthy();
  });
});
