import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Usuario } from '../tipos';
import Usuarios from './Usuarios';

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
      <Usuarios usuario={gerente} />
    </QueryClientProvider>,
  );
};

describe('Usuarios', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockResolvedValue({ data: [] });
  });

  it('muestra el título de la página como h1', () => {
    montar();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Usuarios');
  });

  it('conserva el botón "Nuevo usuario" y abre el formulario', async () => {
    montar();
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo usuario' }));
    expect(screen.getByRole('button', { name: 'Registrar usuario' })).toBeTruthy();
  });
});

const cuenta = {
  id: 5,
  usuario: 'lperez',
  nombreCompleto: 'Luis Pérez',
  perfil: 'Vendedor',
  estado: 'ACTIVA',
  codigoEmpleado: 'EMP-0005',
  ultimoIngreso: null,
  perfilId: 2,
  rolEmpleado: 'VENDEDOR',
  version: 1,
  fechaDesactivacion: null,
};

describe('Usuarios: modales y avisos', () => {
  beforeEach(() => {
    vi.mocked(toast.success).mockClear();
    vi.mocked(api.get).mockImplementation(async (url: string) => ({
      data: url === '/cuentas/opciones' ? { empleados: [], perfiles: [] } : [cuenta],
    }));
  });

  it('"Nuevo usuario" abre un diálogo con el formulario de alta', async () => {
    montar();
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo usuario' }));
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByRole('button', { name: 'Registrar usuario' })).toBeTruthy();
  });

  it('el detalle se abre en un diálogo con la ficha y desde ahí se edita', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole('button', { name: 'Acciones de Luis Pérez' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Ver detalle' }));
    const detalle = await screen.findByRole('dialog');
    expect(within(detalle).getByText('lperez')).toBeTruthy();
    await user.click(within(detalle).getByRole('button', { name: 'Editar' }));
    expect(await within(await screen.findByRole('dialog')).findByRole('button', { name: 'Guardar cambios' })).toBeTruthy();
  });

  it('el éxito de la edición sale como toast', async () => {
    vi.mocked(api.put).mockResolvedValue({ data: { mensaje: 'Cuenta actualizada.' } });
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole('button', { name: 'Acciones de Luis Pérez' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Ver detalle' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Editar' }));
    await user.click(await within(await screen.findByRole('dialog')).findByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Cuenta actualizada.'));
  });

  it('desactivar pide confirmación y el éxito sale como toast', async () => {
    vi.mocked(api.patch).mockResolvedValue({ data: { mensaje: 'Cuenta desactivada.' } });
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole('button', { name: 'Acciones de Luis Pérez' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Desactivar' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Desactivar' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Cuenta desactivada.'));
  });
});
