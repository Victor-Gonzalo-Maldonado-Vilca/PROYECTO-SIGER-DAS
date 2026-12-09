import { cleanup, render, screen } from '@testing-library/react';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import EditarOrden from './EditarOrden';

const detalle = {
  id: 1,
  nroOrden: 'ORD-2026-0001',
  fechaRecepcion: '2026-12-01T10:00:00Z',
  estado: 'EN_PROCESO',
  tipoServicio: 'MANTENIMIENTO',
  descripcion: 'Cambio de aceite',
  cliente: 'Ana Quispe',
  telefono: null,
  placa: '1234-AB',
  modelo: null,
  color: null,
  version: 1,
  editable: true,
  estadosPermitidos: ['EN_PROCESO', 'FINALIZADO'],
  conformidad: null,
  historial: [],
};

describe('EditarOrden', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: detalle } as unknown as AxiosResponse);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('se muestra como sección con el número de orden y confirma con submit', async () => {
    render(<EditarOrden ordenId={1} alCerrar={() => {}} />);

    expect((await screen.findByRole('heading', { level: 2 })).textContent).toContain('Editar orden ORD-2026-0001');
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(screen.getByRole('button', { name: 'Confirmar' }).getAttribute('type')).toBe('submit');
  });
});
