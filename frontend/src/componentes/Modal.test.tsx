// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';

// S16: los modales atrapan el foco y se cierran con Escape salvo mientras guardan.
describe('Modal', () => {
  afterEach(cleanup);

  const montar = (ocupado: boolean) => {
    const alCerrar = vi.fn();
    render(
      <Modal titulo="Detalle de venta" alCerrar={alCerrar} ocupado={ocupado}>
        <button type="button">Aceptar</button>
      </Modal>,
    );
    return alCerrar;
  };

  it('es un diálogo con nombre y cierra con Escape', () => {
    const alCerrar = montar(false);
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Detalle de venta' }), { key: 'Escape' });
    expect(alCerrar).toHaveBeenCalledOnce();
  });

  it('no cierra con Escape mientras guarda', () => {
    const alCerrar = montar(true);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(alCerrar).not.toHaveBeenCalled();
  });
});
