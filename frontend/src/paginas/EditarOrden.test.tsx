import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosResponse } from 'axios';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import EditarOrden from './EditarOrden';

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));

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
    vi.clearAllMocks();
  });

  it('se muestra como diálogo de formulario con el número de orden y confirma con submit', async () => {
    render(<EditarOrden ordenId={1} alCerrar={() => {}} />);

    expect((await screen.findByRole('heading', { level: 2, name: /Editar orden/ })).textContent).toContain('Editar orden ORD-2026-0001');
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(screen.getByRole('button', { name: 'Confirmar' }).getAttribute('type')).toBe('submit');
  });

  it('al confirmar muestra un toast y avisa al cierre', async () => {
    const usuario = userEvent.setup();
    const alCerrar = vi.fn();
    vi.spyOn(api, 'put').mockResolvedValue({ data: { mensaje: 'Orden actualizada', nroOrden: 'ORD-2026-0001', estado: 'EN_PROCESO' } } as unknown as AxiosResponse);
    render(<EditarOrden ordenId={1} alCerrar={alCerrar} />);

    await usuario.click(await screen.findByRole('button', { name: 'Confirmar' }));
    expect(toast.success).toHaveBeenCalledWith('Orden actualizada: ORD-2026-0001 · Estado: En proceso');
    expect(alCerrar).toHaveBeenCalledWith('Orden actualizada: ORD-2026-0001 · Estado: En proceso');
  });

  it('en solo lectura muestra el detalle en un diálogo sin botón Confirmar', async () => {
    render(<EditarOrden ordenId={1} soloLectura alCerrar={() => {}} />);

    expect(await screen.findByText('Cambio de aceite')).toBeTruthy();
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Confirmar' })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Cerrar' }).length).toBeGreaterThan(0);
  });
});
