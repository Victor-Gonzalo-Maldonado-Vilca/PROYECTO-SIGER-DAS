import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Usuario } from '../tipos';
import Perfiles from './Perfiles';

vi.mock('../api/cliente', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  leerErrorApi: (e: unknown) => ({ mensaje: String(e) }),
}));
import { api } from '../api/cliente';
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));
import { toast } from 'sonner';

const gerente: Usuario = { id: 1, usuario: 'g', nombreCompleto: 'Gerente', rol: 'GERENTE', modulos: [] };

const montar = () => {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={cliente}>
      <Perfiles />
    </QueryClientProvider>,
  );
};

describe('Perfiles', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockResolvedValue({ data: [] });
  });

  it('muestra el título de la página como h1', () => {
    montar();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Perfiles');
  });

  it('conserva el botón "Nuevo perfil" y abre el formulario', async () => {
    montar();
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo perfil' }));
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeTruthy();
  });
});

describe('Perfiles: módulos', () => {
  it('agrupa los módulos en un fieldset con leyenda y deja deshabilitados los de solo Gerente', async () => {
    vi.mocked(api.get).mockImplementation(async (url: string) => ({
      data:
        url === '/perfiles/modulos'
          ? [
              { codigo: 'MOD-03', nombre: 'Inventario', esFinanciero: false, soloGerente: false },
              { codigo: 'MOD-08', nombre: 'Personal', esFinanciero: true, soloGerente: true },
            ]
          : [],
    }));
    const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={cliente}>
        <Perfiles />
      </QueryClientProvider>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo perfil' }));
    const grupo = await screen.findByRole('group', { name: /Módulos habilitados/ });
    expect(grupo.tagName).toBe('FIELDSET');
    const inventario = await screen.findByRole('checkbox', { name: /Inventario/ });
    const personal = screen.getByRole('checkbox', { name: /Personal/ });
    expect(inventario.hasAttribute('disabled')).toBe(false);
    expect(personal.hasAttribute('disabled')).toBe(true);
  });
});

const perfil = { id: 4, codigo: 'PER-0004', nombre: 'Caja', rol: 'VENDEDOR', descripcion: null, modulos: [], version: 1 };

describe('Perfiles: modales y avisos', () => {
  beforeEach(() => {
    vi.mocked(toast.success).mockClear();
    vi.mocked(api.get).mockImplementation(async (url: string) => ({ data: url === '/perfiles' ? [perfil] : [] }));
  });

  it('"Nuevo perfil" abre un diálogo con el formulario de alta', async () => {
    montar();
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo perfil' }));
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByLabelText('Nombre del perfil')).toBeTruthy();
  });

  it('el éxito del alta sale como toast', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { mensaje: 'Perfil registrado.' } });
    montar();
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo perfil' }));
    fireEvent.click(await within(await screen.findByRole('dialog')).findByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Perfil registrado.'));
  });

  it('el detalle se abre en un diálogo con la ficha del perfil', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole('button', { name: 'Acciones de Caja' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Ver detalle' }));
    expect(within(await screen.findByRole('dialog')).getByText('PER-0004')).toBeTruthy();
  });

  it('eliminar pide confirmación y el éxito sale como toast', async () => {
    vi.mocked(api.delete).mockResolvedValue({ data: { mensaje: 'Perfil eliminado.' } });
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole('button', { name: 'Acciones de Caja' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Eliminar' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Eliminar' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Perfil eliminado.'));
  });
});
