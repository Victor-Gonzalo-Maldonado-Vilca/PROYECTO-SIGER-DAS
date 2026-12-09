import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Usuario } from '../tipos';
import Personal from './Personal';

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
      <Personal />
    </QueryClientProvider>,
  );
};

describe('Personal', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockResolvedValue({ data: [] });
  });

  it('muestra el título de la página como h1', () => {
    montar();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Personal');
  });

  it('conserva el botón "Nuevo empleado" y abre el formulario', async () => {
    montar();
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo empleado' }));
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeTruthy();
  });
});

const ana = { id: 7, codigo: 'EMP-0007', nombreCompleto: 'Ana Pérez', dni: '12345678', cargo: 'Cajera', rol: 'VENDEDOR' };

describe('Personal: modales y avisos', () => {
  beforeEach(() => {
    vi.mocked(toast.success).mockClear();
    vi.mocked(api.get).mockResolvedValue({ data: [ana] });
  });

  it('"Nuevo empleado" abre un diálogo con el formulario de alta', async () => {
    montar();
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo empleado' }));
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByRole('button', { name: 'Guardar' })).toBeTruthy();
    expect(within(dialogo).getByLabelText('Nombre completo')).toBeTruthy();
  });

  it('el éxito del alta se avisa con un toast y cierra el diálogo', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { mensaje: 'Empleado registrado.', codigoEmpleado: 'EMP-0008' } });
    montar();
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo empleado' }));
    fireEvent.click(await within(await screen.findByRole('dialog')).findByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Empleado registrado. Código: EMP-0008.'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('las acciones de la fila están en el menú "Acciones de Ana Pérez" con Ver, Editar y Eliminar', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole('button', { name: 'Acciones de Ana Pérez' }));
    expect(await screen.findByRole('menuitem', { name: 'Ver detalle' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Editar' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Eliminar' })).toBeTruthy();
  });

  it('eliminar pide confirmación y el éxito sale como toast', async () => {
    vi.mocked(api.delete).mockResolvedValue({ data: { mensaje: 'Empleado eliminado.' } });
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole('button', { name: 'Acciones de Ana Pérez' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Eliminar' }));
    const confirmacion = await screen.findByRole('alertdialog');
    await user.click(within(confirmacion).getByRole('button', { name: 'Eliminar' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Empleado eliminado.'));
  });
});
