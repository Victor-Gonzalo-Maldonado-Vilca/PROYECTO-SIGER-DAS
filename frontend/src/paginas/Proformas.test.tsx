import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { api } from '../api/cliente';
import type { Usuario } from '../tipos';
import Proformas from './Proformas';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const proforma = {
  id: 4,
  nroProforma: 'PF-0004',
  ordenId: null,
  nroOrden: null,
  cliente: 'Ana Pérez',
  fecha: '2026-12-01T10:00:00Z',
  total: 118,
  estado: 'PENDIENTE',
  facturada: false,
  editable: true,
  eliminable: true,
};
const detalle = { ...proforma, version: 1, clienteId: 2, documentoCliente: '12345678', placa: null, partidas: [], subtotal: 100, igv: 18 };

const usuario: Usuario = { id: 1, usuario: 'g', nombreCompleto: 'G', rol: 'GERENTE', modulos: ['MOD-04'] };

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Proformas usuario={usuario} />
    </QueryClientProvider>,
  );

describe('Proformas: migración al sistema de diseño v2', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: [] } as unknown as AxiosResponse);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('muestra el encabezado de página como h1', async () => {
    montar();
    const titulo = await screen.findByRole('heading', { level: 1, name: 'Proformas' });
    expect(titulo.textContent).toBe('Proformas');
  });

  it('conserva el control principal', async () => {
    montar();
    expect(await screen.findByRole('button', { name: 'Nueva proforma' })).toBeTruthy();
  });

  const conLista = () =>
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/proformas') return { data: [proforma] } as unknown as AxiosResponse;
      if (url === '/proformas/4') return { data: detalle } as unknown as AxiosResponse;
      return { data: [] } as unknown as AxiosResponse;
    });

  it('las acciones de la fila están en el menú «Acciones de …» con su ícono', async () => {
    conLista();
    montar();
    const usuarioEv = userEvent.setup();
    await screen.findByText('PF-0004');
    expect(screen.queryByRole('button', { name: 'Ver' })).toBeNull();
    await usuarioEv.click(screen.getByRole('button', { name: 'Acciones de PF-0004' }));
    for (const nombre of ['Ver detalle', 'Editar', 'Eliminar']) {
      expect((await screen.findByRole('menuitem', { name: nombre })).querySelector('svg')).toBeTruthy();
    }
  });

  it('«Nueva proforma» abre el formulario en un diálogo', async () => {
    montar();
    const usuarioEv = userEvent.setup();
    await usuarioEv.click(await screen.findByRole('button', { name: 'Nueva proforma' }));
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByLabelText('Repuesto')).toBeTruthy();
    expect(within(dialogo).getByRole('button', { name: 'Guardar' })).toBeTruthy();
  });

  it('«Ver detalle» abre un diálogo de solo lectura con el estado', async () => {
    conLista();
    montar();
    const usuarioEv = userEvent.setup();
    await screen.findByText('PF-0004');
    await usuarioEv.click(screen.getByRole('button', { name: 'Acciones de PF-0004' }));
    await usuarioEv.click(await screen.findByRole('menuitem', { name: 'Ver detalle' }));
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByText('Pendiente')).toBeTruthy();
    expect(within(dialogo).getByText('Ana Pérez')).toBeTruthy();
  });

  it('eliminar pide confirmación en un diálogo de alerta y el éxito se avisa con un toast', async () => {
    conLista();
    const borrar = vi.spyOn(api, 'delete').mockResolvedValue({ data: { mensaje: 'Proforma eliminada' } } as unknown as AxiosResponse);
    montar();
    const usuarioEv = userEvent.setup();
    await screen.findByText('PF-0004');
    await usuarioEv.click(screen.getByRole('button', { name: 'Acciones de PF-0004' }));
    await usuarioEv.click(await screen.findByRole('menuitem', { name: 'Eliminar' }));
    const alerta = await screen.findByRole('alertdialog');
    await usuarioEv.click(within(alerta).getByRole('button', { name: 'Eliminar definitivamente' }));
    expect(borrar).toHaveBeenCalledWith('/proformas/4');
    expect(toast.success).toHaveBeenCalledWith('Proforma eliminada');
  });
});
