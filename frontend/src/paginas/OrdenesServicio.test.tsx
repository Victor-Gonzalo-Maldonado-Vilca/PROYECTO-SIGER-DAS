import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosResponse } from 'axios';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import OrdenesServicio from './OrdenesServicio';

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));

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

const respuesta = (data: unknown) => ({ data }) as unknown as AxiosResponse;

describe('OrdenesServicio', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/ordenes/proximo-numero') return respuesta({ nroOrdenReferencial: 'ORD-2026-0002', fecha: '2026-12-02T10:00:00Z' });
      if (url === '/ordenes/1/eliminacion') {
        return respuesta({ ordenId: 1, nroOrden: 'ORD-2026-0001', resumen: 'Orden ORD-2026-0001', advertencia: 'Se eliminará la orden', motivos: [{ codigo: 'ERROR', etiqueta: 'Error de registro' }] });
      }
      return respuesta([orden]);
    });
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('abre con el título de la página, el botón Nueva orden y el estado con su tono', async () => {
    render(<OrdenesServicio />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Órdenes de servicio');
    expect(screen.getByRole('button', { name: 'Nueva orden' })).toBeTruthy();
    await screen.findByText('ORD-2026-0001');
    expect(screen.getByText('En proceso').getAttribute('data-tono')).toBe('azul');
  });

  it('las acciones de la fila están en el menú con Ver detalle, Editar, Repuestos y Eliminar', async () => {
    const usuario = userEvent.setup();
    render(<OrdenesServicio />);
    await screen.findByText('ORD-2026-0001');

    expect(screen.queryByRole('button', { name: 'Ver detalle' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Eliminar' })).toBeNull();
    await usuario.click(screen.getByRole('button', { name: 'Acciones de ORD-2026-0001' }));
    for (const nombre of ['Ver detalle', 'Editar', 'Repuestos', 'Eliminar']) {
      expect(await screen.findByRole('menuitem', { name: nombre })).toBeTruthy();
    }
  });

  it('Nueva orden abre un diálogo con el formulario y el éxito muestra un toast', async () => {
    const usuario = userEvent.setup();
    const publicar = vi.spyOn(api, 'post').mockResolvedValue(respuesta({ mensaje: 'Orden registrada', nroOrden: 'ORD-2026-0002', estado: 'RECEPCIONADO' }));
    render(<OrdenesServicio />);
    await screen.findByText('ORD-2026-0001');

    expect(screen.queryByLabelText('Placa')).toBeNull();
    await usuario.click(screen.getByRole('button', { name: 'Nueva orden' }));
    const dialogo = await screen.findByRole('dialog');
    await usuario.type(within(dialogo).getByLabelText('Nombres'), 'Luis');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Guardar' }));

    expect(publicar).toHaveBeenCalledWith('/ordenes', expect.objectContaining({ nombresCliente: 'Luis' }));
    expect(toast.success).toHaveBeenCalledWith('Orden registrada: ORD-2026-0002 · Estado: Recepcionado');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('Eliminar abre una confirmación', async () => {
    const usuario = userEvent.setup();
    render(<OrdenesServicio />);
    await screen.findByText('ORD-2026-0001');

    await usuario.click(screen.getByRole('button', { name: 'Acciones de ORD-2026-0001' }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Eliminar' }));
    expect(await screen.findByRole('alertdialog')).toBeTruthy();
  });
});
