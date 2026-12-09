import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import Ingresos from './Ingresos';

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));
const { toast } = await import('sonner');

const INGRESO = { id: 9, codigo: 'ING-0009', fecha: '2026-03-10', area: 'Venta de Repuestos', monto: 150, concepto: 'Venta mostrador' };
const respuesta = <T,>(data: T) => ({ data }) as AxiosResponse<T>;

function montar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <Ingresos />
    </QueryClientProvider>,
  );
}

describe('Ingresos', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockImplementation(async (url) => respuesta(url === '/ingresos' ? [INGRESO] : []));
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.mocked(toast.success).mockClear();
  });

  it('muestra el título y el botón de alta estándar, sin formulario en línea', async () => {
    montar();

    expect(screen.getByRole('heading', { level: 1, name: 'Ingresos' })).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Nuevo ingreso' })).toBeTruthy();
    expect(screen.queryByLabelText('Concepto')).toBeNull();
  });

  it('"Nuevo ingreso" abre un diálogo con el formulario de registro', async () => {
    const usuario = userEvent.setup();
    montar();
    await usuario.click(await screen.findByRole('button', { name: 'Nuevo ingreso' }));

    const dialogo = await screen.findByRole('dialog', { name: 'Registrar ingreso' });
    expect(within(dialogo).getByLabelText('Concepto')).toBeTruthy();
    expect(within(dialogo).getByRole('button', { name: 'Registrar Ingreso' })).toBeTruthy();
  });

  it('el éxito del registro muestra un toast y cierra el diálogo', async () => {
    vi.spyOn(api, 'post').mockResolvedValue(respuesta({ mensaje: 'Ingreso registrado correctamente.' }));
    const usuario = userEvent.setup();
    montar();
    await usuario.click(await screen.findByRole('button', { name: 'Nuevo ingreso' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Registrar ingreso' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Registrar Ingreso' }));

    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith('Ingreso registrado correctamente.'));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('la acción de la fila está en el menú y la baja pide confirmación con el motivo', async () => {
    const baja = vi.spyOn(api, 'delete').mockResolvedValue(respuesta({ mensaje: 'Ingreso eliminado.' }));
    const usuario = userEvent.setup();
    montar();
    await screen.findByText('Venta mostrador');
    expect(screen.queryByRole('button', { name: 'Eliminar Ingreso' })).toBeNull();

    await usuario.click(screen.getByRole('button', { name: 'Acciones de ING-0009' }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Eliminar ingreso' }));

    const dialogo = await screen.findByRole('alertdialog', { name: 'Eliminar ingreso' });
    await usuario.type(within(dialogo).getByLabelText('Motivo de Eliminación'), 'Duplicado');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar Eliminación' }));

    await vi.waitFor(() => expect(baja).toHaveBeenCalledWith('/ingresos/9', { data: { motivo: 'Duplicado' } }));
    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith('Ingreso eliminado.'));
  });
});
