import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Usuario } from '../tipos';
import Perfiles from './Perfiles';

vi.mock('../api/cliente', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  leerErrorApi: (e: unknown) => ({ mensaje: String(e) }),
}));
import { api } from '../api/cliente';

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
