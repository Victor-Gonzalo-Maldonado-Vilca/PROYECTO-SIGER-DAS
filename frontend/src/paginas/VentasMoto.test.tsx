import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import type { Usuario } from '../tipos';
import VentasMoto from './VentasMoto';

const usuario: Usuario = { id: 1, usuario: 'g', nombreCompleto: 'G', rol: 'GERENTE', modulos: ['MOD-04'] };

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <VentasMoto usuario={usuario} />
    </QueryClientProvider>,
  );

describe('VentasMoto: migración al sistema de diseño v2', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { ventas: [], total: 0, mensaje: null } } as unknown as AxiosResponse);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('muestra el encabezado de página como h1', async () => {
    montar();
    const titulo = await screen.findByRole('heading', { level: 1, name: 'Venta de motos' });
    expect(titulo.textContent).toBe('Venta de motos');
  });

  it('conserva el control principal', async () => {
    montar();
    expect((await screen.findByRole('button', { name: 'Registrar venta' })).getAttribute('type')).toBe('button');
  });
});
