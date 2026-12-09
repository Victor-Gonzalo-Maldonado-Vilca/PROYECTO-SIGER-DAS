import { cleanup, render, screen } from '@testing-library/react';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import EliminarOrden from './EliminarOrden';

describe('EliminarOrden', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: { ordenId: 1, nroOrden: 'ORD-1', resumen: 'Orden ORD-1', advertencia: 'Se eliminará', motivos: [{ codigo: 'ERROR', etiqueta: 'Error de registro' }] },
    } as unknown as AxiosResponse);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('se muestra como sección y conserva el botón Eliminar', async () => {
    render(<EliminarOrden ordenId={1} alCerrar={() => {}} />);

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Eliminar orden de servicio');
    expect((await screen.findByRole('button', { name: 'Eliminar' })).getAttribute('type')).toBe('submit');
  });
});
