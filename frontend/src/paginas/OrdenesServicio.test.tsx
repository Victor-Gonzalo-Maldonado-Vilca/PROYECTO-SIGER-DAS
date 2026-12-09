import { cleanup, render, screen } from '@testing-library/react';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import OrdenesServicio from './OrdenesServicio';

const orden = {
  id: 1,
  nroOrden: 'ORD-2026-0001',
  fechaRecepcion: '2026-12-01T10:00:00Z',
  estado: 'EN_PROCESO',
  tipoServicio: 'MANTENIMIENTO',
  descripcion: 'Cambio de aceite',
  cliente: 'Ana Quispe',
  telefono: '959123456',
  placa: '1234-AB',
  modelo: null,
};

describe('OrdenesServicio', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: [orden] } as unknown as AxiosResponse);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('abre con el título de la página y conserva las acciones de la orden', async () => {
    render(<OrdenesServicio />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Órdenes de servicio');
    expect(screen.getByRole('button', { name: 'Nueva orden' })).toBeTruthy();
    await screen.findByText('ORD-2026-0001');
    expect(screen.getByRole('button', { name: 'Ver detalle' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Repuestos' })).toBeTruthy();
    expect(screen.getByText('En proceso').getAttribute('data-tono')).toBe('azul');
  });
});
