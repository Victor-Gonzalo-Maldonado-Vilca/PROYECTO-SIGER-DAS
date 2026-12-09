import { cleanup, render, screen } from '@testing-library/react';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import RepuestosOrden from './RepuestosOrden';

describe('RepuestosOrden', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      const data = url.endsWith('/catalogo-repuestos')
        ? []
        : { orden: { id: 1, nroOrden: 'ORD-1', estado: 'EN_PROCESO', cliente: 'Ana', placa: null }, admiteRepuestos: true, items: [], total: 0 };
      return { data } as unknown as AxiosResponse;
    });
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('se muestra como sección con el estado de la orden y el botón Agregar repuesto', async () => {
    render(<RepuestosOrden ordenId={1} alCerrar={() => {}} />);

    expect((await screen.findByRole('heading', { level: 2 })).textContent).toBe('Repuestos de la orden ORD-1');
    expect(screen.getByText('En proceso').getAttribute('data-tono')).toBe('azul');
    expect(screen.getByRole('button', { name: 'Agregar repuesto' }).getAttribute('type')).toBe('submit');
  });
});
