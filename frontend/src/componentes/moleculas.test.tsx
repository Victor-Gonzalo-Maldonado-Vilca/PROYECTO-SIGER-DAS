import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PackageIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { Buscador } from './Buscador';
import { Campo } from './Campo';
import { ChipFiltro } from './ChipFiltro';
import { EstadoVacio } from './EstadoVacio';
import { EtiquetaEstado } from './EtiquetaEstado';
import { MenuAcciones } from './MenuAcciones';

// S1, S5, S7: moléculas de DESIGN.md §7 sobre los átomos de shadcn.

describe('Campo', () => {
  it('asocia la etiqueta y la ayuda con el control', () => {
    render(
      <Campo id="nombre" etiqueta="Nombre" ayuda="Como figura en el DNI.">
        <Input />
      </Campo>,
    );
    const control = screen.getByLabelText('Nombre');
    expect(control).toHaveProperty('id', 'nombre');
    expect(control.getAttribute('aria-invalid')).toBeNull();
    expect(control.getAttribute('aria-describedby')).toBe('nombre-ayuda');
    expect(screen.getByText('Como figura en el DNI.').id).toBe('nombre-ayuda');
  });

  it('sin error conserva el aria-invalid que trae el control', () => {
    render(
      <Campo id="tipo" etiqueta="Tipo">
        <Input aria-invalid={false} />
      </Campo>,
    );
    expect(screen.getByLabelText('Tipo').getAttribute('aria-invalid')).toBe('false');
  });

  it('con error marca el control y muestra el mensaje en lugar de la ayuda', () => {
    render(
      <Campo id="stock" etiqueta="Stock mínimo" ayuda="Unidades." error="MSG-105 El stock mínimo debe ser mayor que cero.">
        <Input />
      </Campo>,
    );
    const control = screen.getByLabelText('Stock mínimo');
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(control.getAttribute('aria-describedby')).toBe('stock-error');
    expect(screen.getByText('MSG-105 El stock mínimo debe ser mayor que cero.').id).toBe('stock-error');
    expect(screen.queryByText('Unidades.')).toBeNull();
  });

  it('marca los campos obligatorios sin depender solo del asterisco', () => {
    render(
      <Campo id="ruc" etiqueta="RUC" requerido>
        <Input />
      </Campo>,
    );
    expect(screen.getByLabelText(/RUC/)).toHaveProperty('required', true);
  });
});

describe('Buscador', () => {
  function Controlado({ alCambiar }: { alCambiar: (valor: string) => void }) {
    const [valor, setValor] = useState('');
    return (
      <Buscador
        etiqueta="Buscar producto"
        placeholder="Nombre o código"
        valor={valor}
        alCambiar={(nuevo) => {
          setValor(nuevo);
          alCambiar(nuevo);
        }}
      />
    );
  }

  it('escribe, muestra el botón de limpiar y lo vacía', () => {
    const alCambiar = vi.fn();
    render(<Controlado alCambiar={alCambiar} />);
    const caja = screen.getByRole('searchbox', { name: 'Buscar producto' });
    expect(screen.queryByRole('button', { name: 'Limpiar búsqueda' })).toBeNull();

    fireEvent.change(caja, { target: { value: 'bujía' } });
    expect(alCambiar).toHaveBeenLastCalledWith('bujía');

    fireEvent.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }));
    expect(alCambiar).toHaveBeenLastCalledWith('');
    expect(caja).toHaveProperty('value', '');
    expect(document.activeElement).toBe(caja);
  });

  it('Escape vacía la búsqueda', () => {
    const alCambiar = vi.fn();
    render(<Controlado alCambiar={alCambiar} />);
    const caja = screen.getByRole('searchbox', { name: 'Buscar producto' });
    fireEvent.change(caja, { target: { value: 'cadena' } });
    fireEvent.keyDown(caja, { key: 'Escape' });
    expect(alCambiar).toHaveBeenLastCalledWith('');
  });
});

describe('EtiquetaEstado', () => {
  it('pinta el tono pedido con su texto', () => {
    render(<EtiquetaEstado tono="verde">Óptimo</EtiquetaEstado>);
    const etiqueta = screen.getByText('Óptimo');
    expect(etiqueta.className).toContain('bg-tono-verde');
    expect(etiqueta.className).toContain('text-tono-verde-texto');
  });
});

describe('EstadoVacio', () => {
  it('muestra título, descripción y acción', () => {
    render(
      <EstadoVacio icono={PackageIcon} titulo="Sin productos" descripcion="Registra el primer ingreso." accion={<Button>Registrar ingreso</Button>} />,
    );
    expect(screen.getByRole('heading', { name: 'Sin productos' })).toBeTruthy();
    expect(screen.getByText('Registra el primer ingreso.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Registrar ingreso' })).toBeTruthy();
  });
});

describe('MenuAcciones', () => {
  it('abre el menú y ejecuta la acción elegida', async () => {
    const usuario = userEvent.setup();
    const editar = vi.fn();
    const eliminar = vi.fn();
    render(
      <MenuAcciones
        etiqueta="Acciones de Bujía NGK"
        acciones={[
          { etiqueta: 'Editar', icono: PencilIcon, alSeleccionar: editar },
          { etiqueta: 'Eliminar', icono: Trash2Icon, alSeleccionar: eliminar, destructiva: true },
        ]}
      />,
    );
    await usuario.click(screen.getByRole('button', { name: 'Acciones de Bujía NGK' }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Eliminar' }));
    expect(eliminar).toHaveBeenCalledOnce();
    expect(editar).not.toHaveBeenCalled();
  });
});

describe('ChipFiltro', () => {
  const OPCIONES = [
    { valor: 'optimo', etiqueta: 'Óptimo', conteo: 12 },
    { valor: 'critico', etiqueta: 'Crítico', conteo: 3 },
    { valor: 'preventivo', etiqueta: 'Preventivo', conteo: 5 },
  ];

  function Controlado() {
    const [seleccion, setSeleccion] = useState<string[]>([]);
    return <ChipFiltro etiqueta="Semáforo" opciones={OPCIONES} seleccion={seleccion} alCambiar={setSeleccion} />;
  }

  it('resume la selección en el chip y permite limpiarla', async () => {
    const usuario = userEvent.setup();
    render(<Controlado />);
    await usuario.click(screen.getByRole('button', { name: 'Semáforo' }));
    await usuario.click(await screen.findByRole('checkbox', { name: /Crítico/ }));
    expect(screen.getByRole('button', { name: 'Semáforo: Crítico' })).toBeTruthy();

    await usuario.click(screen.getByRole('checkbox', { name: /Óptimo/ }));
    expect(screen.getByRole('button', { name: 'Semáforo: 2 elegidos' })).toBeTruthy();
    expect(screen.getByText('12')).toBeTruthy();

    await usuario.click(screen.getByRole('button', { name: 'Limpiar filtro' }));
    expect(screen.getByRole('button', { name: 'Semáforo' })).toBeTruthy();
  });
});
