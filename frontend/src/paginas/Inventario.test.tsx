import { cleanup, render, screen } from '@testing-library/react';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import type { Rol } from '../tipos';
import Inventario from './Inventario';

// S38: la pestaña de venta de repuestos sigue los roles de la ruta del backend.

const montar = (rol: Rol) =>
  render(<Inventario usuario={{ id: 1, usuario: 'u', nombreCompleto: 'U', rol, modulos: ['MOD-03'] }} />);

describe('Inventario: título', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: [] } as unknown as AxiosResponse);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('abre con el h1 "Inventario" y la acción de entrada del gerente', async () => {
    montar('GERENTE');

    expect(screen.getByRole('heading', { level: 1, name: 'Inventario' })).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Registrar entrada' })).toBeTruthy();
  });
});

describe('Inventario: pestaña de venta de repuestos', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: [] } as unknown as AxiosResponse);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it.each<[Rol, boolean]>([
    ['GERENTE', true],
    ['VENDEDOR', true],
    ['MECANICO', false],
  ])('para %s, visible: %s', async (rol, visible) => {
    montar(rol);
    await screen.findByRole('tab', { name: /Productos/ });

    expect(screen.queryByRole('tab', { name: 'Venta de repuestos' }) !== null).toBe(visible);
  });
});
