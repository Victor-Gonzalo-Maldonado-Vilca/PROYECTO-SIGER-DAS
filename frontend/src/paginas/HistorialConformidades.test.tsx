import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosResponse } from 'axios';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import HistorialConformidades from './HistorialConformidades';

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));

const fila = { id: 5, nroConformidad: 'CON-0005', fechaEmision: '2026-12-01T10:00:00Z', nroOrden: 'ORD-1', placa: '1234-AB', cliente: 'Ana', kilometraje: 1200, precioTotal: 50 };
const detalle = { ...fila, version: 3, trabajosRealizados: 'Cambio de aceite', insumosEmpleados: 'Aceite 10W40', observaciones: null, usuario: 'ana', eliminable: true };

const respuesta = (data: unknown) => ({ data }) as unknown as AxiosResponse;
const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <HistorialConformidades />
    </QueryClientProvider>,
  );

describe('HistorialConformidades', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/conformidades') return respuesta({ total: 1, filas: [fila] });
      if (url === '/conformidades/5/eliminacion') return respuesta({ advertencia: 'Se eliminará la conformidad' });
      if (url === '/conformidades/5/firma') return Promise.reject(new Error('sin firma'));
      return respuesta(detalle);
    });
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('se muestra como sección con el buscador y el total', async () => {
    montar();

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Historial de conformidades');
    expect(screen.getByRole('button', { name: 'Buscar' }).getAttribute('type')).toBe('submit');
    await screen.findByText(/Total de registros encontrados: 1/);
  });

  it('las acciones de la fila están en el menú con Ver detalle, Editar y Eliminar', async () => {
    const usuario = userEvent.setup();
    montar();
    await screen.findByText('CON-0005');

    expect(screen.queryByRole('button', { name: 'Ver detalle' })).toBeNull();
    await usuario.click(screen.getByRole('button', { name: 'Acciones de CON-0005' }));
    for (const nombre of ['Ver detalle', 'Editar', 'Eliminar']) {
      expect(await screen.findByRole('menuitem', { name: nombre })).toBeTruthy();
    }
  });

  it('Ver detalle abre un diálogo de detalle', async () => {
    const usuario = userEvent.setup();
    montar();
    await screen.findByText('CON-0005');

    await usuario.click(screen.getByRole('button', { name: 'Acciones de CON-0005' }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Ver detalle' }));
    expect(await screen.findByText('Cambio de aceite')).toBeTruthy();
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('Buscar va antes que Limpiar filtro, como en el resto de pantallas', () => {
    montar();

    const botones = screen.getAllByRole('button').map((b) => b.textContent);
    expect(botones.indexOf('Buscar')).toBeLessThan(botones.indexOf('Limpiar filtro'));
  });

  it('el detalle deja bajo el título solo la fecha y ordena los datos en secciones', async () => {
    const usuario = userEvent.setup();
    montar();
    await screen.findByText('CON-0005');

    await usuario.click(screen.getByRole('button', { name: 'Acciones de CON-0005' }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Ver detalle' }));
    const dialogo = await screen.findByRole('dialog');

    const descripcion = dialogo.querySelector('[data-slot="dialog-description"]');
    expect(descripcion?.textContent).toBe(`Emitida el ${new Date(fila.fechaEmision).toLocaleString('es-PE')}`);
    const secciones = [...dialogo.querySelectorAll('h3')].map((h) => h.textContent);
    expect(secciones).toEqual(['Orden y cliente', 'Servicio', 'Firma del cliente']);
    for (const [etiqueta, valor] of [
      ['Orden', 'ORD-1'],
      ['Cliente', 'Ana'],
      ['Placa', '1234-AB'],
      ['Registrada por', 'ana'],
    ]) {
      expect(screen.getByText(etiqueta, { selector: 'dt' }).nextElementSibling?.textContent).toBe(valor);
    }
  });

  it('Editar guarda con la versión y muestra un toast', async () => {
    const usuario = userEvent.setup();
    const actualizar = vi.spyOn(api, 'put').mockResolvedValue(respuesta({ mensaje: 'Conformidad actualizada' }));
    montar();
    await screen.findByText('CON-0005');

    await usuario.click(screen.getByRole('button', { name: 'Acciones de CON-0005' }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Editar' }));
    await usuario.click(await screen.findByRole('button', { name: 'Guardar' }));
    expect(actualizar).toHaveBeenCalledWith('/conformidades/5', expect.objectContaining({ version: 3, kilometraje: 1200 }));
    expect(toast.success).toHaveBeenCalledWith('Conformidad actualizada');
  });

  it('Eliminar pide confirmación y muestra un toast al confirmar', async () => {
    const usuario = userEvent.setup();
    const borrar = vi.spyOn(api, 'delete').mockResolvedValue(respuesta({ mensaje: 'Conformidad eliminada' }));
    montar();
    await screen.findByText('CON-0005');

    await usuario.click(screen.getByRole('button', { name: 'Acciones de CON-0005' }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Eliminar' }));
    expect(await screen.findByRole('alertdialog')).toBeTruthy();
    expect(await screen.findByText('Se eliminará la conformidad')).toBeTruthy();
    await usuario.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(borrar).toHaveBeenCalledWith('/conformidades/5');
    expect(toast.success).toHaveBeenCalledWith('Conformidad eliminada');
  });
});
