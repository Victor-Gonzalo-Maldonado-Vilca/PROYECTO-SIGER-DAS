import { cleanup, render, screen } from '@testing-library/react';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import AlertasStock from './AlertasStock';

// Prueba de humo del rediseño: el panel vive dentro de Inventario, por eso su título es un h3.

describe('AlertasStock', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockImplementation(async (url) =>
      ({ data: url === '/inventario/umbrales' ? { filas: [] } : [] }) as unknown as AxiosResponse,
    );
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('muestra los títulos de sus tarjetas y el botón de umbral para el gerente', async () => {
    render(<AlertasStock esAdmin />);

    expect(screen.getByRole('heading', { level: 3, name: 'Estado de stock' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Alertas de stock mínimo' })).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Configurar umbral' })).toBeTruthy();
  });
});
