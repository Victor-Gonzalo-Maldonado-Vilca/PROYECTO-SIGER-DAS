import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosResponse } from 'axios';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import RepuestosOrden from './RepuestosOrden';

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));

const item = { productoId: 7, codigo: 'BUJ-1', nombre: 'Bujía NGK', cantidad: 2, precioUnitario: 10, subtotal: 20, fechaRegistro: '2026-12-01T10:00:00Z', usuario: 'ana' };

describe('RepuestosOrden', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      const data = url.endsWith('/catalogo-repuestos')
        ? []
        : { orden: { id: 1, nroOrden: 'ORD-1', estado: 'EN_PROCESO', cliente: 'Ana', placa: null }, admiteRepuestos: true, items: [item], total: 20 };
      return { data } as unknown as AxiosResponse;
    });
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('se muestra como diálogo con el estado de la orden y el botón Agregar repuesto', async () => {
    render(<RepuestosOrden ordenId={1} alCerrar={() => {}} />);

    expect((await screen.findByRole('heading', { level: 2 })).textContent).toBe('Repuestos de la orden ORD-1');
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('En proceso').getAttribute('data-tono')).toBe('azul');
    expect(screen.getByRole('button', { name: 'Agregar repuesto' }).getAttribute('type')).toBe('submit');
  });

  it('al modificar, Retirar está en el menú de acciones de la fila y guardar muestra un toast', async () => {
    const usuario = userEvent.setup();
    const actualizar = vi.spyOn(api, 'put').mockResolvedValue({ data: { mensaje: 'Repuestos actualizados', total: 0, alertas: [] } } as unknown as AxiosResponse);
    render(<RepuestosOrden ordenId={1} alCerrar={() => {}} />);

    await usuario.click(await screen.findByRole('button', { name: 'Modificar repuestos' }));
    expect(screen.queryByRole('button', { name: 'Retirar' })).toBeNull();
    await usuario.click(screen.getByRole('button', { name: 'Acciones de Bujía NGK' }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Retirar' }));
    await usuario.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(actualizar).toHaveBeenCalledWith('/ordenes/1/repuestos', { cambios: [{ productoId: 7, cantidadPrevia: 2, cantidad: 0 }] });
    expect(toast.success).toHaveBeenCalledWith('Repuestos actualizados · Total de repuestos: S/ 0.00');
  });
});
