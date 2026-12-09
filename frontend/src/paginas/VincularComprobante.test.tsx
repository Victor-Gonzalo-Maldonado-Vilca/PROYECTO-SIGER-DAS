import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import VincularComprobante from './VincularComprobante';


const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <VincularComprobante />
    </QueryClientProvider>,
  );

describe('VincularComprobante: migración al sistema de diseño v2', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: [] } as unknown as AxiosResponse);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('muestra el encabezado de página como h1', async () => {
    montar();
    const titulo = await screen.findByRole('heading', { level: 1, name: 'Vincular comprobante' });
    expect(titulo.textContent).toBe('Vincular comprobante');
  });

  it('conserva el control principal', async () => {
    montar();
    expect(await screen.findByLabelText(/Orden de servicio Finalizada/)).toBeTruthy();
  });
});
