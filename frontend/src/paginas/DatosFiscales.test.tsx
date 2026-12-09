import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import DatosFiscales from './DatosFiscales';

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <DatosFiscales />
    </QueryClientProvider>,
  );

describe('DatosFiscales: migración al sistema de diseño v2', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { datos: null } } as unknown as AxiosResponse);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('muestra el encabezado de página como h1', async () => {
    montar();
    const titulo = await screen.findByRole('heading', { level: 1, name: 'Datos fiscales' });
    expect(titulo.textContent).toBe('Datos fiscales');
  });

  it('conserva el control principal', async () => {
    montar();
    expect(await screen.findByLabelText('RUC')).toBeTruthy();
  });
});
