import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { api } from '../api/cliente';
import type { Usuario } from '../tipos';
import Clientes from './Clientes';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const cliente = {
  id: 5,
  tipoDocumento: 'DNI',
  numeroDocumento: '12345678',
  nombre: 'Ana Pérez',
  telefono: null,
  correo: null,
  direccion: null,
  estado: 'ACTIVO',
  version: 1,
  fechaRegistro: '2026-12-01T10:00:00Z',
};

const usuario: Usuario = { id: 1, usuario: 'g', nombreCompleto: 'G', rol: 'GERENTE', modulos: ['MOD-04'] };

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Clientes usuario={usuario} />
    </QueryClientProvider>,
  );

describe('Clientes: migración al sistema de diseño v2', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: [] } as unknown as AxiosResponse);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('muestra el encabezado de página como h1', async () => {
    montar();
    const titulo = await screen.findByRole('heading', { level: 1, name: 'Clientes' });
    expect(titulo.textContent).toBe('Clientes');
  });

  it('conserva el control principal', async () => {
    montar();
    expect(await screen.findByRole('button', { name: 'Nuevo cliente' })).toBeTruthy();
  });

  it('muestra el mensaje de lista vacía sin el código del catálogo (S15)', async () => {
    montar();
    expect(await screen.findByText('No se encontraron clientes que coincidan con la búsqueda.')).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/MSG-\d+/);
  });

  const conCliente = () =>
    vi.spyOn(api, 'get').mockImplementation(async (url) => ({ data: url === '/clientes/5' ? cliente : [cliente] }) as unknown as AxiosResponse);

  it('las acciones de la fila están en el menú «Acciones de …» con su ícono', async () => {
    conCliente();
    montar();
    const usuarioEv = userEvent.setup();
    await screen.findByText('Ana Pérez');
    expect(screen.queryByRole('button', { name: /Ver detalle/ })).toBeNull();
    await usuarioEv.click(screen.getByRole('button', { name: 'Acciones de Ana Pérez' }));
    for (const nombre of ['Ver detalle', 'Historial', 'Editar', 'Inhabilitar']) {
      expect((await screen.findByRole('menuitem', { name: nombre })).querySelector('svg')).toBeTruthy();
    }
  });

  it('«Nuevo cliente» abre el formulario en un diálogo y el éxito se avisa con un toast', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { mensaje: 'Cliente registrado' } } as unknown as AxiosResponse);
    montar();
    const usuarioEv = userEvent.setup();
    await usuarioEv.click(await screen.findByRole('button', { name: 'Nuevo cliente' }));
    const dialogo = await screen.findByRole('dialog');
    await usuarioEv.type(within(dialogo).getByLabelText('N.° de documento'), '12345678');
    await usuarioEv.click(within(dialogo).getByRole('button', { name: 'Guardar' }));
    expect(post).toHaveBeenCalledOnce();
    expect(toast.success).toHaveBeenCalledWith('Cliente registrado');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('«Ver detalle» abre un diálogo de solo lectura con el estado del cliente', async () => {
    conCliente();
    montar();
    const usuarioEv = userEvent.setup();
    await screen.findByText('Ana Pérez');
    await usuarioEv.click(screen.getByRole('button', { name: 'Acciones de Ana Pérez' }));
    await usuarioEv.click(await screen.findByRole('menuitem', { name: 'Ver detalle' }));
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByText('Activo')).toBeTruthy();
  });

  it('inhabilitar pide confirmación en un diálogo de alerta y avisa con un toast', async () => {
    conCliente();
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { mensaje: 'Cliente inhabilitado' } } as unknown as AxiosResponse);
    montar();
    const usuarioEv = userEvent.setup();
    await screen.findByText('Ana Pérez');
    await usuarioEv.click(screen.getByRole('button', { name: 'Acciones de Ana Pérez' }));
    await usuarioEv.click(await screen.findByRole('menuitem', { name: 'Inhabilitar' }));
    const alerta = await screen.findByRole('alertdialog');
    await usuarioEv.click(within(alerta).getByRole('button', { name: 'Confirmar inhabilitación' }));
    expect(post).toHaveBeenCalledWith('/clientes/5/inhabilitar', { version: 1 });
    expect(toast.success).toHaveBeenCalledWith('Cliente inhabilitado');
  });
});
