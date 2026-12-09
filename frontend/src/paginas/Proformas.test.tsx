import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import type { Usuario } from '../tipos';
import Proformas from './Proformas';

const usuario: Usuario = { id: 1, usuario: 'g', nombreCompleto: 'G', rol: 'GERENTE', modulos: ['MOD-04'] };

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Proformas usuario={usuario} />
    </QueryClientProvider>,
  );

describe('Proformas: migración al sistema de diseño v2', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: [] } as unknown as AxiosResponse);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('muestra el encabezado de página como h1', async () => {
    montar();
    const titulo = await screen.findByRole('heading', { level: 1, name: 'Proformas' });
    expect(titulo.textContent).toBe('Proformas');
  });

  it('conserva el control principal', async () => {
    montar();
    expect(await screen.findByRole('button', { name: 'Nueva proforma' })).toBeTruthy();
  });
});
