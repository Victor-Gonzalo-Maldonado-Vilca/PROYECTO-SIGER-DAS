import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { api } from '../api/cliente';
import VincularComprobante from './VincularComprobante';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <VincularComprobante />
    </QueryClientProvider>,
  );

describe('VincularComprobante: migración al sistema de diseño v2', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: [] } as unknown as AxiosResponse);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('muestra el encabezado de página como h1', async () => {
    montar();
    const titulo = await screen.findByRole('heading', { level: 1, name: 'Vincular comprobante' });
    expect(titulo.textContent).toBe('Vincular comprobante');
  });

  it('conserva el control principal', async () => {
    montar();
    expect(await screen.findByLabelText(/Orden de servicio Finalizada/)).toBeTruthy();
  });

  it('confirmar la vinculación se hace en un diálogo de confirmación y el éxito avisa con un toast', async () => {
    const comprobante = {
      id: 8,
      tipo: 'BOLETA',
      numeroCompleto: 'B001-8',
      fechaEmision: '2026-12-01T10:00:00Z',
      estado: 'EMITIDO',
      cliente: { tipoDocumento: 'DNI', numeroDocumento: '12345678', nombre: 'Ana Pérez' },
      items: [{ descripcion: 'Cambio de aceite', cantidad: 1, importe: 118 }],
      subtotal: 100,
      igv: 18,
      total: 118,
    };
    const detalle = {
      orden: { id: 1, nroOrden: 'OS-1', estado: 'FINALIZADO', comprobanteId: null, fechaVinculacion: null },
      cliente: { nombre: 'Ana Pérez', tipoDocumento: 'DNI', numeroDocumento: '12345678', telefono: null },
      vehiculo: { placa: 'ABC-123', modelo: null, color: null },
      servicios: [],
      repuestos: [],
      bloqueo: null,
      comprobante: null,
    };
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/ordenes/por-vincular')
        return { data: [{ id: 1, nroOrden: 'OS-1', cliente: 'Ana Pérez', placa: 'ABC-123', comprobanteEmitido: true }] } as unknown as AxiosResponse;
      if (url === '/ordenes/1/vinculacion') return { data: detalle } as unknown as AxiosResponse;
      if (url === '/ordenes/1/vinculacion/comprobante') return { data: comprobante } as unknown as AxiosResponse;
      return { data: [] } as unknown as AxiosResponse;
    });
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { mensaje: 'Comprobante vinculado' } } as unknown as AxiosResponse);
    montar();
    const usuarioEv = userEvent.setup();
    await screen.findByRole('option', { name: /OS-1/ });
    await usuarioEv.selectOptions(screen.getByLabelText(/Orden de servicio Finalizada/), '1');
    await usuarioEv.click(await screen.findByRole('button', { name: 'Vincular comprobante' }));
    const alerta = await screen.findByRole('alertdialog');
    // S27: el comprobante a vincular se muestra como documento en un modal amplio con ícono.
    expect(within(alerta).getByRole('article', { name: 'Boleta de venta electrónica B001-8' })).toBeTruthy();
    expect(alerta.querySelector('[data-slot="dialogo-icono"]')).not.toBeNull();
    await usuarioEv.click(within(alerta).getByRole('button', { name: 'Confirmar vinculación' }));
    expect(post).toHaveBeenCalledWith('/ordenes/1/vinculacion', { comprobanteId: 8 });
    expect(toast.success).toHaveBeenCalledWith('Comprobante vinculado');
  });
});
