import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import Proveedores from './Proveedores';

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));
const { toast } = await import('sonner');

const PROVEEDOR = {
  id: 4,
  codigo: 'PRV-0004',
  nombre: 'Motopartes Sur',
  ruc: '20123456789',
  direccion: 'Av. Industrial 123',
  rubroId: 1,
  rubro: 'Repuestos',
  contacto: 'Rosa Mamani',
  telefono: null,
  correo: null,
  precioCosto: null,
  precioVenta: null,
  version: 1,
};

const respuesta = <T,>(data: T) => ({ data }) as AxiosResponse<T>;

function montar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <Proveedores />
    </QueryClientProvider>,
  );
}

describe('Proveedores', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/proveedores') return respuesta([PROVEEDOR]);
      if (url === '/proveedores/rubros') return respuesta([{ id: 1, nombre: 'Repuestos' }]);
      return respuesta(PROVEEDOR);
    });
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.mocked(toast.success).mockClear();
  });

  it('muestra el título y el botón de alta estándar', async () => {
    montar();

    expect(screen.getByRole('heading', { level: 1, name: 'Proveedores' })).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Nuevo proveedor' })).toBeTruthy();
  });

  it('agrupa las acciones de la fila en el menú con Ver detalle, Editar y Eliminar', async () => {
    const usuario = userEvent.setup();
    montar();
    await screen.findByText('Motopartes Sur');
    expect(screen.queryByRole('button', { name: 'Ver Detalle' })).toBeNull();

    await usuario.click(screen.getByRole('button', { name: 'Acciones de Motopartes Sur' }));

    expect(await screen.findByRole('menuitem', { name: 'Ver detalle' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Editar' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Eliminar' })).toBeTruthy();
  });

  it('Ver detalle abre un diálogo de detalle con sus secciones', async () => {
    const usuario = userEvent.setup();
    montar();
    await screen.findByText('Motopartes Sur');
    await usuario.click(screen.getByRole('button', { name: 'Acciones de Motopartes Sur' }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Ver detalle' }));

    const dialogo = await screen.findByRole('dialog', { name: 'Detalle del proveedor' });
    expect(within(dialogo).getByText('Av. Industrial 123')).toBeTruthy();
    expect(within(dialogo).getByRole('heading', { name: 'Contacto' })).toBeTruthy();
  });

  it('"Nuevo proveedor" abre un diálogo con el formulario de alta', async () => {
    const usuario = userEvent.setup();
    montar();
    await usuario.click(await screen.findByRole('button', { name: 'Nuevo proveedor' }));

    const dialogo = await screen.findByRole('dialog', { name: 'Registrar proveedor' });
    expect(within(dialogo).getByLabelText('Nombre del Proveedor')).toBeTruthy();
    expect(within(dialogo).getByRole('button', { name: 'Guardar' })).toBeTruthy();
  });

  it('el éxito del alta muestra un toast y cierra el diálogo', async () => {
    vi.spyOn(api, 'post').mockResolvedValue(respuesta({ mensaje: 'Proveedor registrado correctamente.' }));
    const usuario = userEvent.setup();
    montar();
    await usuario.click(await screen.findByRole('button', { name: 'Nuevo proveedor' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Registrar proveedor' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Guardar' }));

    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith('Proveedor registrado correctamente.'));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByText('Proveedor registrado correctamente.')).toBeNull();
  });

  it('Eliminar pide confirmación en un diálogo y llama a la baja', async () => {
    const baja = vi.spyOn(api, 'delete').mockResolvedValue(respuesta({ mensaje: 'Proveedor eliminado.' }));
    const usuario = userEvent.setup();
    montar();
    await screen.findByText('Motopartes Sur');
    await usuario.click(screen.getByRole('button', { name: 'Acciones de Motopartes Sur' }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Eliminar' }));

    const dialogo = await screen.findByRole('alertdialog', { name: 'Eliminar proveedor' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar Eliminación' }));

    await vi.waitFor(() => expect(baja).toHaveBeenCalledWith('/proveedores/4'));
    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith('Proveedor eliminado.'));
  });
});
