import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AxiosError, type AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import VentaRepuestos from './VentaRepuestos';

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));
const { toast } = await import('sonner');

// S38: soporte de MOD-03; la red se simula sobre el mismo cliente `api`.

const CLIENTES = [{ id: 7, nombre: 'Ana Quispe' }];
const PRODUCTOS = [
  { id: 1, codigo: 'REP-1', nombre: 'Bujía', precioVenta: 12.5, stockActual: 10 },
  { id: 2, codigo: 'REP-2', nombre: 'Cadena', precioVenta: 40, stockActual: 3 },
  { id: 3, codigo: 'REP-3', nombre: 'Sin precio', precioVenta: 0, stockActual: 5 },
];
const ALERTA = 'Bujía NGK llegó a su stock mínimo.';

const respuesta = <T,>(data: T) => ({ data }) as AxiosResponse<T>;

async function montar() {
  const alVender = vi.fn(async () => {});
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <VentaRepuestos alVender={alVender} />
    </QueryClientProvider>,
  );
  await screen.findByRole('button', { name: 'Registrar venta' });
  return alVender;
}

const campo = (nombre: string) => screen.getByRole(nombre.startsWith('Cantidad') ? 'spinbutton' : 'combobox', { name: nombre }) as HTMLInputElement;
const elegir = (nombre: string, valor: string) => fireEvent.change(campo(nombre), { target: { value: valor } });
const pulsar = (nombre: string) => fireEvent.click(screen.getByRole('button', { name: nombre }));
const opcion = (lista: string, valor: string) => campo(lista).querySelector(`option[value="${valor}"]`) as HTMLOptionElement;

describe('VentaRepuestos', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockImplementation(async (url) =>
      respuesta(url === '/inventario/destinatarios' ? CLIENTES : PRODUCTOS),
    );
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.mocked(toast.success).mockClear();
  });

  it('envía cliente y líneas como números, sin las líneas vacías', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue(respuesta({ mensaje: 'Venta registrada', notificaciones: [] }));
    await montar();
    elegir('Cliente', '7');
    elegir('Repuesto 1', '1');
    elegir('Cantidad 1', '2');
    pulsar('Agregar repuesto');
    elegir('Repuesto 2', '2');
    pulsar('Agregar repuesto');
    pulsar('Registrar venta');

    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith('Venta registrada'));
    expect(post).toHaveBeenCalledExactlyOnceWith('/inventario/ventas-repuesto', {
      clienteId: 7,
      items: [
        { productoId: 1, cantidad: 2 },
        { productoId: 2, cantidad: 1 },
      ],
    });
  });

  it('calcula el total de las líneas', async () => {
    await montar();
    elegir('Repuesto 1', '1');
    elegir('Cantidad 1', '2');
    pulsar('Agregar repuesto');
    elegir('Repuesto 2', '2');

    expect(screen.getByText('Total: S/ 65.00')).toBeTruthy();
  });

  it('muestra el mensaje y la alerta, reinicia el formulario y avisa al padre', async () => {
    vi.spyOn(api, 'post').mockResolvedValue(
      respuesta({ mensaje: 'Venta registrada', notificaciones: [{ codigo: 'MSG-136', mensaje: ALERTA }] }),
    );
    const alVender = await montar();
    elegir('Cliente', '7');
    elegir('Repuesto 1', '1');
    elegir('Cantidad 1', '4');
    pulsar('Agregar repuesto');
    pulsar('Registrar venta');

    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith('Venta registrada'));
    expect(await screen.findByText(ALERTA)).toBeTruthy();
    expect(screen.queryByText('Venta registrada')).toBeNull();
    await waitFor(() => expect(alVender).toHaveBeenCalledOnce());
    expect(campo('Cliente').value).toBe('');
    expect(campo('Repuesto 1').value).toBe('');
    expect(campo('Cantidad 1').value).toBe('1');
    expect(screen.queryByRole('combobox', { name: 'Repuesto 2' })).toBeNull();
  });

  it('marca el campo del error del backend y conserva lo escrito', async () => {
    const error = new AxiosError('rechazada');
    error.response = { status: 400, data: { mensaje: 'Seleccione un cliente.', campo: 'clienteId' } } as AxiosResponse;
    vi.spyOn(api, 'post').mockRejectedValue(error);
    const alVender = await montar();
    elegir('Repuesto 1', '1');
    pulsar('Registrar venta');

    await screen.findByText('Seleccione un cliente.');
    expect(campo('Cliente').getAttribute('aria-invalid')).toBe('true');
    expect(campo('Repuesto 1').getAttribute('aria-invalid')).toBe('false');
    expect(campo('Repuesto 1').value).toBe('1');
    expect(alVender).not.toHaveBeenCalled();
  });

  it('marca los repuestos cuando el error del backend es de las líneas', async () => {
    const error = new AxiosError('rechazada');
    error.response = { status: 400, data: { mensaje: 'Revise los repuestos.', campo: 'items' } } as AxiosResponse;
    vi.spyOn(api, 'post').mockRejectedValue(error);
    await montar();
    pulsar('Agregar repuesto');
    pulsar('Registrar venta');

    await screen.findByText('Revise los repuestos.');
    expect(campo('Repuesto 1').getAttribute('aria-invalid')).toBe('true');
    expect(campo('Repuesto 2').getAttribute('aria-invalid')).toBe('true');
    expect(campo('Cliente').getAttribute('aria-invalid')).toBe('false');
  });

  it('deshabilita el botón mientras guarda', async () => {
    vi.spyOn(api, 'post').mockReturnValue(new Promise<never>(() => {}));
    await montar();
    pulsar('Registrar venta');

    const boton = await screen.findByRole('button', { name: 'Guardando…' });
    expect((boton as HTMLButtonElement).disabled).toBe(true);
  });

  it('no permite elegir un repuesto repetido o sin precio', async () => {
    await montar();
    elegir('Repuesto 1', '1');
    pulsar('Agregar repuesto');

    expect(opcion('Repuesto 2', '1').disabled).toBe(true);
    expect(opcion('Repuesto 2', '2').disabled).toBe(false);
    expect(opcion('Repuesto 2', '3').disabled).toBe(true);
    expect(opcion('Repuesto 1', '1').disabled).toBe(false);
  });
});
