import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import TiposTransaccion from './TiposTransaccion';

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));
const { toast } = await import('sonner');

const TIPO = {
  id: 3,
  codigo: 'TTR-0003',
  nombre: 'Venta de repuestos',
  descripcion: 'Ventas de mostrador',
  estado: 'ACTIVO' as const,
  fechaCreacion: '2026-01-15T10:00:00.000Z',
  version: 1,
};

const respuesta = <T,>(data: T) => ({ data }) as AxiosResponse<T>;

function montar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <TiposTransaccion />
    </QueryClientProvider>,
  );
}

describe('TiposTransaccion', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockImplementation(async (url) => respuesta(url === '/tipos-transaccion' ? [TIPO] : TIPO));
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.mocked(toast.success).mockClear();
  });

  it('muestra el título y el botón de alta estándar', async () => {
    montar();

    expect(screen.getByRole('heading', { level: 1, name: 'Tipos de transacción' })).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Nuevo tipo de transacción' })).toBeTruthy();
  });

  it('agrupa las acciones de la fila en el menú con Ver detalle, Editar y Eliminar', async () => {
    const usuario = userEvent.setup();
    montar();
    await screen.findByText('Venta de repuestos');
    expect(screen.queryByRole('button', { name: 'Ver Detalle' })).toBeNull();

    await usuario.click(screen.getByRole('button', { name: 'Acciones de Venta de repuestos' }));

    expect(await screen.findByRole('menuitem', { name: 'Ver detalle' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Editar' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Eliminar' })).toBeTruthy();
  });

  it('Ver detalle abre un diálogo de detalle con el estado', async () => {
    const usuario = userEvent.setup();
    montar();
    await screen.findByText('Venta de repuestos');
    await usuario.click(screen.getByRole('button', { name: 'Acciones de Venta de repuestos' }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Ver detalle' }));

    const dialogo = await screen.findByRole('dialog', { name: 'Detalle del tipo de transacción' });
    expect(within(dialogo).getByText('Ventas de mostrador')).toBeTruthy();
    expect(within(dialogo).getByText('Activo')).toBeTruthy();
  });

  it('"Nuevo tipo de transacción" abre un diálogo con el formulario de alta', async () => {
    const usuario = userEvent.setup();
    montar();
    await usuario.click(await screen.findByRole('button', { name: 'Nuevo tipo de transacción' }));

    const dialogo = await screen.findByRole('dialog', { name: 'Registrar tipo de transacción' });
    expect(within(dialogo).getByLabelText('Nombre')).toBeTruthy();
    expect(within(dialogo).getByRole('button', { name: 'Guardar' })).toBeTruthy();
  });

  it('el éxito del alta muestra un toast y cierra el diálogo', async () => {
    vi.spyOn(api, 'post').mockResolvedValue(respuesta({ mensaje: 'Tipo registrado correctamente.' }));
    const usuario = userEvent.setup();
    montar();
    await usuario.click(await screen.findByRole('button', { name: 'Nuevo tipo de transacción' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Registrar tipo de transacción' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Guardar' }));

    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith('Tipo registrado correctamente.'));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByText('Tipo registrado correctamente.')).toBeNull();
  });

  it('Eliminar abre una confirmación con el motivo y envía la baja', async () => {
    const baja = vi.spyOn(api, 'delete').mockResolvedValue(respuesta({ mensaje: 'Tipo eliminado.' }));
    const usuario = userEvent.setup();
    montar();
    await screen.findByText('Venta de repuestos');
    await usuario.click(screen.getByRole('button', { name: 'Acciones de Venta de repuestos' }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Eliminar' }));

    const dialogo = await screen.findByRole('alertdialog', { name: 'Eliminar tipo de transacción' });
    await usuario.selectOptions(within(dialogo).getByLabelText('Motivo de eliminación'), 'Registro duplicado');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar Eliminación' }));

    await vi.waitFor(() =>
      expect(baja).toHaveBeenCalledWith('/tipos-transaccion/3', { data: { motivo: 'Registro duplicado', observaciones: '' } }),
    );
    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith('Tipo eliminado.'));
  });
});
