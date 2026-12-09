import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Usuario } from '../tipos';
import Sueldos from './Sueldos';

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
      <Sueldos />
    </QueryClientProvider>,
  );
};

describe('Sueldos', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockResolvedValue({ data: [] });
  });

  it('muestra el título de la página como h1', () => {
    montar();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Sueldos');
  });

  it('conserva el botón "Nuevo sueldo" y abre el formulario', async () => {
    montar();
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo sueldo' }));
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeTruthy();
  });
});

const sueldo = { id: 3, empleadoId: 7, codigoEmpleado: 'EMP-0007', empleado: 'Ana Pérez', monto: 1500, fechaVigencia: '2026-01-01' };

describe('Sueldos: modales y avisos', () => {
  beforeEach(() => {
    vi.mocked(toast.success).mockClear();
    vi.mocked(api.get).mockImplementation(async (url: string) => ({ data: url === '/sueldos' ? [sueldo] : [] }));
  });

  it('"Nuevo sueldo" abre un diálogo con el formulario de alta', async () => {
    montar();
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo sueldo' }));
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByLabelText('Monto (S/)')).toBeTruthy();
  });

  it('el botón del encabezado sigue a la pestaña activa: en Pagos es "Nuevo pago" y abre un diálogo', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole('tab', { name: 'Pagos' }));
    await user.click(await screen.findByRole('button', { name: 'Nuevo pago' }));
    expect(within(await screen.findByRole('dialog')).getByLabelText('Monto del pago (S/)')).toBeTruthy();
  });

  it('el éxito del alta se avisa con un toast', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { mensaje: 'Sueldo registrado.' } });
    montar();
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo sueldo' }));
    fireEvent.click(await within(await screen.findByRole('dialog')).findByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Sueldo registrado.'));
  });

  it('eliminar pide confirmación y el éxito sale como toast', async () => {
    vi.mocked(api.delete).mockResolvedValue({ data: { mensaje: 'Sueldo eliminado.' } });
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole('button', { name: 'Acciones de Ana Pérez' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Eliminar' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Eliminar' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Sueldo eliminado.'));
  });
});
