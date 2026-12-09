import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosResponse } from 'axios';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import EliminarOrden from './EliminarOrden';

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));

describe('EliminarOrden', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: { ordenId: 1, nroOrden: 'ORD-1', resumen: 'Orden ORD-1', advertencia: 'Se eliminará', motivos: [{ codigo: 'ERROR', etiqueta: 'Error de registro' }] },
    } as unknown as AxiosResponse);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('se muestra como confirmación con el botón Eliminar', async () => {
    render(<EliminarOrden ordenId={1} alCerrar={() => {}} />);

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Eliminar orden de servicio');
    expect(await screen.findByRole('alertdialog')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Eliminar' })).toBeTruthy();
  });

  it('exige el motivo y, al confirmar, elimina y muestra un toast', async () => {
    const usuario = userEvent.setup();
    const alCerrar = vi.fn();
    const borrar = vi.spyOn(api, 'delete').mockResolvedValue({ data: { mensaje: 'Orden eliminada', nroOrden: 'ORD-1' } } as unknown as AxiosResponse);
    render(<EliminarOrden ordenId={1} alCerrar={alCerrar} />);

    const dialogo = await screen.findByRole('alertdialog');
    await usuario.click(await within(dialogo).findByRole('button', { name: 'Eliminar' }));
    expect(await within(dialogo).findByText('Motivo de Eliminación no seleccionado')).toBeTruthy();
    expect(borrar).not.toHaveBeenCalled();

    await usuario.selectOptions(within(dialogo).getByLabelText('Motivo de eliminación'), 'ERROR');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Eliminar' }));
    expect(borrar).toHaveBeenCalledWith('/ordenes/1', { data: { motivo: 'ERROR', observaciones: '' } });
    expect(toast.success).toHaveBeenCalledWith('Orden eliminada: ORD-1');
    expect(alCerrar).toHaveBeenCalledWith('Orden eliminada: ORD-1');
  });
});
