import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import Gastos from './Gastos';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('../api/cliente', async (original) => ({
  ...(await original<typeof import('../api/cliente')>()),
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

const GASTO = { id: 7, concepto: 'Alquiler', monto: 500, fecha: '2026-12-01', categoria: 'Local', categoriaId: 1, areaId: null, version: 1 };

const datos = (ruta: string) => {
  if (ruta === '/gastos') return [GASTO];
  if (ruta === '/gastos/categorias') return [{ id: 1, nombre: 'Local' }];
  if (ruta === '/gastos/7') return GASTO;
  return [];
};

const montar = () => {
  vi.mocked(api.get).mockImplementation(async (ruta: string) => ({ data: datos(ruta) }));
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Gastos />
    </QueryClientProvider>,
  );
};

describe('Gastos: encabezado y controles', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('muestra el título como h1 y conserva el control principal', async () => {
    montar();

    const titulo = await screen.findByRole('heading', { level: 1 });
    expect(titulo.textContent).toBe('Gastos operativos');
    expect(screen.getAllByRole('button', { name: 'Nuevo gasto' }).length).toBeGreaterThan(0);
  });

  it('el encabezado va en la tipografía del sistema, sin clases heredadas', async () => {
    const { container } = montar();
    await screen.findByRole('heading', { level: 1 });

    expect(container.querySelector('.encabezado, .tarjeta, .busqueda') === null).toBe(true);
  });

  it('las acciones de la fila están en el menú "Acciones de …" con Editar y Eliminar', async () => {
    const usuario = userEvent.setup();
    montar();

    expect(screen.queryByRole('button', { name: 'Editar' })).toBeNull();
    await usuario.click(await screen.findByRole('button', { name: 'Acciones de Alquiler' }));

    expect(await screen.findByRole('menuitem', { name: 'Editar' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Eliminar' })).toBeTruthy();
  });

  it('"Nuevo gasto" abre un diálogo con el formulario', async () => {
    const usuario = userEvent.setup();
    montar();

    await usuario.click(await screen.findByRole('button', { name: 'Nuevo gasto' }));

    const dialogo = await screen.findByRole('dialog');
    expect(dialogo.textContent).toContain('Registrar gasto');
    expect(screen.getByLabelText('Concepto')).toBeTruthy();
  });

  it('el éxito de registrar muestra un aviso emergente', async () => {
    const { toast } = await import('sonner');
    vi.mocked(api.post).mockResolvedValue({ data: { mensaje: 'Gasto registrado correctamente.' } });
    const usuario = userEvent.setup();
    montar();

    await usuario.click(await screen.findByRole('button', { name: 'Nuevo gasto' }));
    await usuario.click(await screen.findByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Gasto registrado correctamente.'));
    expect(api.post).toHaveBeenCalledWith('/gastos', expect.any(Object));
  });

  it('eliminar pide confirmación y avisa con un toast', async () => {
    const { toast } = await import('sonner');
    vi.mocked(api.delete).mockResolvedValue({ data: { mensaje: 'Gasto eliminado.' } });
    const usuario = userEvent.setup();
    montar();

    await usuario.click(await screen.findByRole('button', { name: 'Acciones de Alquiler' }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Eliminar' }));
    await usuario.click(await screen.findByRole('button', { name: 'Confirmar Eliminación' }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Gasto eliminado.'));
    expect(api.delete).toHaveBeenCalledWith('/gastos/7');
  });
});
