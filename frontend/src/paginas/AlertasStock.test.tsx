import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import AlertasStock from './AlertasStock';

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));
const { toast } = await import('sonner');

// Prueba de humo del rediseño: el panel vive dentro de Inventario, por eso su título es un h3.

describe('AlertasStock', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockImplementation(async (url) =>
      ({ data: url === '/inventario/umbrales' ? { filas: [] } : [] }) as unknown as AxiosResponse,
    );
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('muestra los títulos de sus tarjetas y el botón de umbral para el gerente', async () => {
    render(<AlertasStock esAdmin />);

    expect(screen.getByRole('heading', { level: 3, name: 'Estado de stock' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Alertas de stock mínimo' })).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Configurar umbral' })).toBeTruthy();
  });
});

describe('AlertasStock: diálogos y menú de fila', () => {
  const PRODUCTO = { id: 5, codigo: 'REP-5', nombre: 'Bujía NGK', stockActual: 4, stockMinimo: 10, semaforo: 'ROJO' };

  beforeEach(() => {
    vi.spyOn(api, 'get').mockImplementation(
      async (url) => ({ data: url === '/inventario/umbrales' ? { filas: [PRODUCTO] } : [] }) as unknown as AxiosResponse,
    );
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.mocked(toast.success).mockClear();
  });

  it('la acción de la fila está en el menú "Acciones de …" y abre el diálogo del umbral', async () => {
    const usuario = userEvent.setup();
    render(<AlertasStock esAdmin />);
    await screen.findByText(/Bujía NGK/);
    expect(screen.queryByRole('button', { name: 'Editar' })).toBeNull();

    await usuario.click(screen.getByRole('button', { name: 'Acciones de Bujía NGK' }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Editar umbral' }));

    const dialogo = await screen.findByRole('dialog', { name: 'Configurar umbral' });
    expect((within(dialogo).getByLabelText('Umbral mínimo') as HTMLInputElement).value).toBe('10');
    expect((within(dialogo).getByLabelText('Producto') as HTMLSelectElement).disabled).toBe(true);
  });

  it('el éxito de guardar el umbral muestra un toast y cierra el diálogo', async () => {
    const put = vi
      .spyOn(api, 'put')
      .mockResolvedValue({ data: { mensaje: 'Umbral guardado correctamente.', notificacion: null } } as unknown as AxiosResponse);
    const usuario = userEvent.setup();
    render(<AlertasStock esAdmin />);
    await usuario.click(await screen.findByRole('button', { name: 'Configurar umbral' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Configurar umbral' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Guardar' }));

    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith('Umbral guardado correctamente.'));
    expect(put).toHaveBeenCalledWith('/inventario/umbrales', { productoId: '', umbral: '' });
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
