import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { api } from '../api/cliente';
import DatosFiscales from './DatosFiscales';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const datos = {
  emisorId: 1,
  version: 2,
  razonSocial: 'Motos SIGER SAC',
  ruc: '20123456789',
  direccionFiscal: 'Av. Principal 123',
  representante: { nombres: 'Luis Gómez', dni: '87654321', cargo: 'Gerente' },
};

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <DatosFiscales />
    </QueryClientProvider>,
  );

describe('DatosFiscales: migración al sistema de diseño v2', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { datos: null } } as unknown as AxiosResponse);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('muestra el encabezado de página como h1', async () => {
    montar();
    const titulo = await screen.findByRole('heading', { level: 1, name: 'Datos fiscales' });
    expect(titulo.textContent).toBe('Datos fiscales');
  });

  it('conserva el control principal', async () => {
    montar();
    expect(await screen.findByLabelText('RUC')).toBeTruthy();
  });

  it('sin datos el registro se abre en un diálogo y «Nuevo registro fiscal» lo reabre', async () => {
    montar();
    const usuarioEv = userEvent.setup();
    const dialogo = await screen.findByRole('dialog');
    await usuarioEv.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await usuarioEv.click(screen.getByRole('button', { name: 'Nuevo registro fiscal' }));
    expect(within(await screen.findByRole('dialog')).getByLabelText('RUC')).toBeTruthy();
  });

  it('con datos, Editar y Eliminar están en el menú de acciones y eliminar avisa con un toast', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { datos } } as unknown as AxiosResponse);
    const borrar = vi.spyOn(api, 'delete').mockResolvedValue({ data: { mensaje: 'Datos fiscales eliminados' } } as unknown as AxiosResponse);
    montar();
    const usuarioEv = userEvent.setup();
    await screen.findByText('Motos SIGER SAC');
    expect(screen.queryByRole('button', { name: 'Eliminar' })).toBeNull();
    await usuarioEv.click(screen.getByRole('button', { name: 'Acciones de datos fiscales' }));
    expect((await screen.findByRole('menuitem', { name: 'Editar' })).querySelector('svg')).toBeTruthy();
    await usuarioEv.click(await screen.findByRole('menuitem', { name: 'Eliminar' }));
    const alerta = await screen.findByRole('alertdialog');
    await usuarioEv.click(within(alerta).getByRole('button', { name: 'Aceptar' }));
    expect(borrar).toHaveBeenCalledOnce();
    expect(toast.success).toHaveBeenCalledWith('Datos fiscales eliminados');
  });
});
