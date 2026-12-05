import { cleanup, render, screen } from '@testing-library/react';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import type { Rol } from '../tipos';
import Inventario from './Inventario';

// S38: la pestaña de venta de repuestos sigue los roles de la ruta del backend.

const montar = (rol: Rol) =>
  render(<Inventario usuario={{ id: 1, usuario: 'u', nombreCompleto: 'U', rol, modulos: ['MOD-03'] }} />);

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
    await screen.findByRole('button', { name: /Productos/ });

    expect(screen.queryByRole('button', { name: 'Venta de repuestos' }) !== null).toBe(visible);
  });
});
