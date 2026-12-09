import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import type { Usuario } from '../tipos';
import Comprobantes from './Comprobantes';

const usuario: Usuario = { id: 1, usuario: 'g', nombreCompleto: 'G', rol: 'GERENTE', modulos: ['MOD-08'] };

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Comprobantes usuario={usuario} />
    </QueryClientProvider>,
  );

describe('Comprobantes: migración al sistema de diseño v2', () => {
  beforeEach(() => {
    // El panel de SUNAT simulada solo existe en desarrollo: aquí la ruta falla y no se muestra.
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url.startsWith('/dev/')) throw new Error('sin panel');
      return { data: [] } as unknown as AxiosResponse;
    });
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('muestra el encabezado de página como h1', async () => {
    montar();
    const titulo = await screen.findByRole('heading', { level: 1, name: 'Comprobantes de pago' });
    expect(titulo.textContent).toBe('Comprobantes de pago');
  });

  it('conserva el control principal', async () => {
    montar();
    expect(await screen.findByRole('tab', { name: 'Boleta' })).toBeTruthy();
  });
});
