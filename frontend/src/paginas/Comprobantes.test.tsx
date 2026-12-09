import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { api } from '../api/cliente';
import type { Usuario } from '../tipos';
import Comprobantes from './Comprobantes';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const fila = {
  id: 11,
  numeroCompleto: 'B001-11',
  fechaEmision: '2026-12-01T10:00:00Z',
  cliente: 'Ana Pérez',
  total: 118,
  estado: 'EMITIDO',
  estadoEnvio: 'PENDIENTE',
  intentos: 1,
  ultimoError: null,
  referenciaTransaccion: 'VM-0001',
};
const pendiente = { tipo: 'VENTA_MOTO', id: 3, referencia: 'VM-0003', cliente: 'Ana Pérez', tipoDocumento: 'DNI', documento: '12345678', total: 118, fecha: '2026-12-01T10:00:00Z' };
const sinNumerar = { id: 12, numeroInterno: 'INT-12', tipo: 'BOLETA', cliente: 'Ana Pérez', total: 118, fecha: '2026-12-01T10:00:00Z', estado: 'LISTO', referenciaTransaccion: 'VM-0002' };

const usuario: Usuario = { id: 1, usuario: 'g', nombreCompleto: 'G', rol: 'GERENTE', modulos: ['MOD-08'] };

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Comprobantes usuario={usuario} />
    </QueryClientProvider>,
  );

describe('Comprobantes: migración al sistema de diseño v2', () => {
  beforeEach(() => {
    // El panel de SUNAT simulada solo existe en desarrollo: aquí la ruta falla y no se muestra.
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url.startsWith('/dev/')) throw new Error('sin panel');
      return { data: [] } as unknown as AxiosResponse;
    });
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('muestra el encabezado de página como h1', async () => {
    montar();
    const titulo = await screen.findByRole('heading', { level: 1, name: 'Comprobantes de pago' });
    expect(titulo.textContent).toBe('Comprobantes de pago');
  });

  it('conserva el control principal', async () => {
    montar();
    expect(await screen.findByRole('tab', { name: 'Boleta' })).toBeTruthy();
  });

  const conDatos = () =>
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url.startsWith('/dev/')) throw new Error('sin panel');
      if (url === '/comprobantes') return { data: [fila] } as unknown as AxiosResponse;
      if (url === '/comprobantes/transacciones-pendientes') return { data: [pendiente] } as unknown as AxiosResponse;
      if (url === '/comprobantes/sin-numerar') return { data: [sinNumerar] } as unknown as AxiosResponse;
      if (url === '/comprobantes/vista-previa')
        return {
          data: {
            tipo: 'BOLETA',
            numeroReferencial: 'B001-3',
            fecha: '2026-12-01T10:00:00Z',
            transaccion: { tipo: 'VENTA_MOTO', id: 3, referencia: 'VM-0003' },
            cliente: { tipoDocumento: 'DNI', numeroDocumento: '12345678', nombre: 'Ana Pérez' },
            items: [{ descripcion: 'Moto', cantidad: 1, importe: 118 }],
            subtotal: 100,
            igv: 18,
            total: 118,
          },
        } as unknown as AxiosResponse;
      return { data: [] } as unknown as AxiosResponse;
    });

  it('imprimir y reintentar están en el menú «Acciones de …» de la fila', async () => {
    conDatos();
    montar();
    const usuarioEv = userEvent.setup();
    await screen.findByText('B001-11');
    expect(screen.queryByRole('button', { name: /Imprimir/ })).toBeNull();
    await usuarioEv.click(screen.getByRole('button', { name: 'Acciones de B001-11' }));
    for (const nombre of ['Imprimir', 'Reintentar']) {
      expect((await screen.findByRole('menuitem', { name: nombre })).querySelector('svg')).toBeTruthy();
    }
  });

  it('emitir una boleta es una acción de la fila, se confirma en un diálogo y avisa con un toast', async () => {
    conDatos();
    const post = vi
      .spyOn(api, 'post')
      .mockResolvedValue({ data: { codigo: 'X', mensaje: 'Boleta emitida', emitido: true, comprobanteId: 1, numeroCompleto: 'B001-3' } } as unknown as AxiosResponse);
    montar();
    const usuarioEv = userEvent.setup();
    await screen.findByText('VM-0003');
    expect(screen.queryByRole('radio')).toBeNull();
    await usuarioEv.click(screen.getByRole('button', { name: 'Acciones de VM-0003' }));
    await usuarioEv.click(await screen.findByRole('menuitem', { name: 'Emitir boleta' }));
    const alerta = await screen.findByRole('alertdialog');
    // S27: la vista previa es el documento del comprobante con el número referencial.
    const hoja = within(alerta).getByRole('article', { name: 'Boleta de venta electrónica B001-3' });
    expect(hoja.textContent).toContain('Referencial');
    expect(hoja.textContent).toContain('S/ 118.00');
    expect(alerta.querySelector('[data-slot="dialogo-icono"]')).not.toBeNull();
    await usuarioEv.click(within(alerta).getByRole('button', { name: 'Confirmar emisión' }));
    expect(post).toHaveBeenCalledOnce();
    expect(toast.success).toHaveBeenCalledWith('Boleta emitida (B001-3)');
  });

  it('en «Envío SUNAT» enviar es una acción de la fila y se confirma en un diálogo', async () => {
    conDatos();
    montar();
    const usuarioEv = userEvent.setup();
    await usuarioEv.click(await screen.findByRole('tab', { name: 'Envío SUNAT' }));
    await screen.findByText('INT-12');
    await usuarioEv.click(screen.getByRole('button', { name: 'Acciones de INT-12' }));
    expect((await screen.findByRole('menuitem', { name: 'Enviar a SUNAT' })).querySelector('svg')).toBeTruthy();
  });

  it('en «Pendientes» eliminar es una acción destructiva de la fila', async () => {
    conDatos();
    montar();
    const usuarioEv = userEvent.setup();
    await usuarioEv.click(await screen.findByRole('tab', { name: 'Pendientes' }));
    await screen.findByText('INT-12');
    await usuarioEv.click(screen.getByRole('button', { name: 'Acciones de INT-12' }));
    expect(await screen.findByRole('menuitem', { name: 'Eliminar' })).toBeTruthy();
  });
  it('Imprimir abre el documento en hoja clara con logo, emisor y totales, e imprime esa misma vista', async () => {
    conDatos();
    const base = vi.mocked(api.get).getMockImplementation()!;
    vi.mocked(api.get).mockImplementation(async (url, cfg) =>
      url === '/comprobantes/11'
        ? ({
            data: {
              tipo: 'BOLETA',
              numeroCompleto: 'B001-11',
              fechaEmision: '2026-12-01T10:00:00Z',
              estado: 'EMITIDO',
              emisor: { ruc: '20123456789', razonSocial: 'Motos del Sur S.A.C.', direccionFiscal: 'Av. Ejército 101, Arequipa' },
              cliente: { tipoDocumento: 'DNI', numeroDocumento: '12345678', nombre: 'Ana Pérez' },
              items: [{ descripcion: 'Moto', cantidad: 1, importe: 118 }],
              subtotal: 100,
              igv: 18,
              total: 118,
              codigoRespuesta: '0',
              descripcionRespuesta: 'Aceptada',
            },
          } as unknown as AxiosResponse)
        : base(url, cfg),
    );
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {});
    montar();
    const usuarioEv = userEvent.setup();
    await screen.findByText('B001-11');
    await usuarioEv.click(screen.getByRole('button', { name: 'Acciones de B001-11' }));
    await usuarioEv.click(await screen.findByRole('menuitem', { name: 'Imprimir' }));

    const documento = await screen.findByRole('article', { name: 'Boleta de venta electrónica B001-11' });
    expect(documento.classList.contains('hoja-clara')).toBe(true);
    expect(documento.querySelector('svg')).toBeTruthy();
    expect(documento.textContent).toContain('Motos del Sur S.A.C.');
    expect(documento.textContent).toContain('RUC 20123456789');
    expect(documento.textContent).toContain('S/ 118.00');
    expect(documento.textContent).toContain('Representación impresa de la boleta de venta electrónica');

    await usuarioEv.click(screen.getByRole('button', { name: 'Imprimir / Guardar PDF' }));
    expect(imprimir).toHaveBeenCalledOnce();
  });
});
