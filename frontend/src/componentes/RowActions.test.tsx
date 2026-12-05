// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Eye, Trash2 } from 'lucide-react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { RowActions } from './RowActions';

afterEach(cleanup);

// Radix abre el menú con pointerdown; jsdom no lo emite con click.
const abrir = () => fireEvent.pointerDown(screen.getByRole('button', { name: 'Acciones de V-001' }), { button: 0, ctrlKey: false });

describe('RowActions', () => {
  it('agrupa las acciones en un menú y deja lo destructivo al final', () => {
    const ver = vi.fn();
    render(
      <RowActions
        etiqueta="V-001"
        acciones={[
          { etiqueta: 'Eliminar', Icono: Trash2, alSeleccionar: vi.fn(), destructiva: true },
          { etiqueta: 'Ver detalle', Icono: Eye, alSeleccionar: ver },
        ]}
      />,
    );
    abrir();
    const items = screen.getAllByRole('menuitem');
    expect(items.map((i) => i.textContent)).toEqual(['Ver detalle', 'Eliminar']);
    expect(items[1].getAttribute('data-variant')).toBe('destructive');
    fireEvent.click(items[0]);
    expect(ver).toHaveBeenCalledOnce();
  });

  it('no muestra el botón si no hay acciones disponibles', () => {
    render(<RowActions etiqueta="V-001" acciones={[]} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('el clic en el menú no llega a la fila', () => {
    const fila = vi.fn();
    render(
      <div onClick={fila}>
        <RowActions etiqueta="V-001" acciones={[{ etiqueta: 'Ver detalle', Icono: Eye, alSeleccionar: vi.fn() }]} />
      </div>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Acciones de V-001' }));
    expect(fila).not.toHaveBeenCalled();
  });
});
