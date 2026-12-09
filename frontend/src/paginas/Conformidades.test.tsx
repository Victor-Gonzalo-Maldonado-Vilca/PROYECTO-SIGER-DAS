import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosResponse } from 'axios';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import Conformidades from './Conformidades';

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Conformidades />
    </QueryClientProvider>,
  );

describe('Conformidades', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      const data = url === '/conformidades' ? { total: 0, filas: [] } : [];
      return { data } as unknown as AxiosResponse;
    });
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('abre con el título de la página, Nueva conformidad y el historial como sección', async () => {
    montar();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Conformidad de servicio');
    expect(screen.getByRole('button', { name: 'Nueva conformidad' })).toBeTruthy();
    expect(screen.queryByLabelText(/Orden de servicio/)).toBeNull();
    expect(screen.getByRole('heading', { level: 2, name: 'Historial de conformidades' })).toBeTruthy();
    await screen.findByText(/Total de registros encontrados: 0/);
  });

  it('Nueva conformidad abre un diálogo con el formulario y Cancelar lo cierra', async () => {
    const usuario = userEvent.setup();
    montar();
    await screen.findByText(/Total de registros encontrados: 0/);

    await usuario.click(screen.getByRole('button', { name: 'Nueva conformidad' }));
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByLabelText(/Orden de servicio/)).toBeTruthy();
    expect(within(dialogo).getByRole('button', { name: 'Guardar' }).getAttribute('type')).toBe('submit');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('el éxito muestra un toast y cierra el diálogo', async () => {
    const usuario = userEvent.setup();
    vi.spyOn(api, 'post').mockResolvedValue({ data: { mensaje: 'Conformidad registrada', nroConformidad: 'CON-1' } } as unknown as AxiosResponse);
    montar();
    await screen.findByText(/Total de registros encontrados: 0/);

    await usuario.click(screen.getByRole('button', { name: 'Nueva conformidad' }));
    await usuario.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Guardar' }));
    expect(toast.success).toHaveBeenCalledWith('Conformidad registrada: CON-1.');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
