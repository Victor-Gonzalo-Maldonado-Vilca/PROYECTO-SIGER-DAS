// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Package, Tags } from 'lucide-react';
import { afterEach, describe, expect, it } from 'vitest';
import { useState } from 'react';
import { useInterfaz } from '@/estado/interfaz';
import { PageTabs } from './PageTabs';

function Prueba() {
  const [valor, setValor] = useState('productos');
  return (
    <PageTabs
      etiqueta="Secciones de inventario"
      valor={valor}
      alCambiar={setValor}
      pestanas={[
        { valor: 'productos', etiqueta: 'Productos', Icono: Package, contador: 12 },
        { valor: 'categorias', etiqueta: 'Categorías', Icono: Tags },
      ]}
    >
      <p>Contenido de {valor}</p>
    </PageTabs>
  );
}

afterEach(() => {
  cleanup();
  act(() => useInterfaz.getState().fijarPestana(null));
});

describe('PageTabs', () => {
  it('muestra pestañas subrayadas con contador y cambia el contenido', () => {
    render(<Prueba />);
    expect(screen.getByRole('tablist', { name: 'Secciones de inventario' }).getAttribute('data-variant')).toBe('line');
    expect(screen.getByRole('tab', { name: /Productos/ }).textContent).toContain('12');
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Categorías' }), { button: 0 });
    expect(screen.getByRole('tab', { name: 'Categorías' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Contenido de categorias')).toBeDefined();
  });

  it('publica la pestaña activa para el breadcrumb y la retira al desmontar', () => {
    const { unmount } = render(<Prueba />);
    expect(useInterfaz.getState().pestana).toBe('Productos');
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Categorías' }), { button: 0 });
    expect(useInterfaz.getState().pestana).toBe('Categorías');
    unmount();
    expect(useInterfaz.getState().pestana).toBeNull();
  });
});
