import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { api } from '../api/cliente';
import type { Usuario } from '../tipos';
import type { FilaVentaMoto } from '../tipos';
import VentasMoto from './VentasMoto';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const venta: FilaVentaMoto = {
  id: 7,
  nroVenta: 'VM-0007',
  fecha: '2026-12-01T10:00:00Z',
  estado: 'SIN_CLIENTE',
  marca: 'Honda',
  modelo: 'XR150',
  anio: 2026,
  color: 'Rojo',
  numeroMotor: 'M123',
  numeroChasis: 'C456',
  tipoVehiculo: 'MOTO',
  cliente: null,
  version: 1,
  precio: 5490,
};

const usuario: Usuario = { id: 1, usuario: 'g', nombreCompleto: 'G', rol: 'GERENTE', modulos: ['MOD-04'] };

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <VentasMoto usuario={usuario} />
    </QueryClientProvider>,
  );

describe('VentasMoto: migración al sistema de diseño v2', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { ventas: [], total: 0, mensaje: null } } as unknown as AxiosResponse);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('muestra el encabezado de página como h1', async () => {
    montar();
    const titulo = await screen.findByRole('heading', { level: 1, name: 'Venta de motos' });
    expect(titulo.textContent).toBe('Venta de motos');
  });

  it('conserva el control principal', async () => {
    montar();
    expect((await screen.findByRole('button', { name: 'Nueva venta de moto' })).getAttribute('type')).toBe('button');
  });

  it('las acciones de la fila están en el menú «Acciones de …» con su ícono', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { ventas: [venta], total: 1, mensaje: null } } as unknown as AxiosResponse);
    montar();
    const usuarioEv = userEvent.setup();
    await screen.findByText('VM-0007');
    expect(screen.queryByRole('button', { name: /Ver detalle/ })).toBeNull();
    await usuarioEv.click(screen.getByRole('button', { name: 'Acciones de VM-0007' }));
    for (const nombre of ['Ver detalle', 'Asociar cliente', 'Editar', 'Eliminar']) {
      expect((await screen.findByRole('menuitem', { name: nombre })).querySelector('svg')).toBeTruthy();
    }
  });

  it('«Ver detalle» abre el detalle en un diálogo con el estado de la venta', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { ventas: [venta], total: 1, mensaje: null } } as unknown as AxiosResponse);
    montar();
    const usuarioEv = userEvent.setup();
    await screen.findByText('VM-0007');
    await usuarioEv.click(screen.getByRole('button', { name: 'Acciones de VM-0007' }));
    await usuarioEv.click(await screen.findByRole('menuitem', { name: 'Ver detalle' }));
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByText('Sin cliente')).toBeTruthy();
    expect(within(dialogo).getByText('M123')).toBeTruthy();
  });

  it('«Nueva venta de moto» abre el formulario en un diálogo y el éxito se avisa con un toast', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { ventas: [], total: 0, mensaje: null } } as unknown as AxiosResponse);
    const post = vi
      .spyOn(api, 'post')
      .mockResolvedValue({ data: { mensaje: 'Venta registrada', nroVenta: 'VM-0008' } } as unknown as AxiosResponse);
    montar();
    const usuarioEv = userEvent.setup();
    await usuarioEv.click(await screen.findByRole('button', { name: 'Nueva venta de moto' }));
    const dialogo = await screen.findByRole('dialog');
    await usuarioEv.type(within(dialogo).getByLabelText('Marca'), 'Honda');
    await usuarioEv.click(within(dialogo).getByRole('button', { name: 'Guardar' }));
    expect(post).toHaveBeenCalledOnce();
    expect(toast.success).toHaveBeenCalledWith('Venta registrada (VM-0008).');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('«Asociar cliente» abre el diálogo de búsqueda con el cliente elegible', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/ventas-moto/clientes')
        return { data: [{ id: 3, tipoDocumento: 'DNI', numeroDocumento: '12345678', nombre: 'Ana Pérez', telefono: null, estado: 'ACTIVO' }] } as unknown as AxiosResponse;
      return { data: { ventas: [venta], total: 1, mensaje: null } } as unknown as AxiosResponse;
    });
    const put = vi
      .spyOn(api, 'put')
      .mockResolvedValue({ data: { mensaje: 'Cliente asociado', nroVenta: 'VM-0007', cliente: 'Ana Pérez' } } as unknown as AxiosResponse);
    montar();
    const usuarioEv = userEvent.setup();
    await screen.findByText('VM-0007');
    await usuarioEv.click(screen.getByRole('button', { name: 'Acciones de VM-0007' }));
    await usuarioEv.click(await screen.findByRole('menuitem', { name: 'Asociar cliente' }));
    const dialogo = await screen.findByRole('dialog');
    await usuarioEv.type(within(dialogo).getByLabelText('DNI, RUC o nombres del cliente'), 'Ana');
    await usuarioEv.click(within(dialogo).getByRole('button', { name: 'Buscar' }));
    await usuarioEv.click(await within(dialogo).findByRole('checkbox', { name: 'Ana Pérez' }));
    await usuarioEv.click(within(dialogo).getByRole('button', { name: 'Confirmar asociación' }));
    expect(put).toHaveBeenCalledOnce();
    expect(toast.success).toHaveBeenCalledWith('Cliente asociado: VM-0007 → Ana Pérez.');
  });

  it('la pestaña «Generar comprobante» ofrece la acción de la fila en el menú', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/ventas-moto/sin-comprobante')
        return {
          data: [{ id: 9, referencia: 'VM-0009', cliente: 'Ana Pérez', tipoDocumento: 'DNI', documento: '12345678', total: 100, fecha: '2026-12-01T10:00:00Z' }],
        } as unknown as AxiosResponse;
      return { data: { ventas: [], total: 0, mensaje: null } } as unknown as AxiosResponse;
    });
    montar();
    const usuarioEv = userEvent.setup();
    await usuarioEv.click(await screen.findByRole('tab', { name: 'Generar comprobante' }));
    await screen.findByText('VM-0009');
    expect(screen.queryByRole('button', { name: 'Generar comprobante' })).toBeNull();
    await usuarioEv.click(screen.getByRole('button', { name: 'Acciones de VM-0009' }));
    expect(await screen.findByRole('menuitem', { name: 'Generar comprobante' })).toBeTruthy();
  });
});
