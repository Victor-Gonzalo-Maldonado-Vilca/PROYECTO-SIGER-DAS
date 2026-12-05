// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataTable, type Columna } from './DataTable';

afterEach(cleanup);

interface Fila { id: number; nombre: string; precio: number }
const filas: Fila[] = [
  { id: 1, nombre: 'Casco', precio: 90 },
  { id: 2, nombre: 'Aceite', precio: 35 },
  { id: 3, nombre: 'Bujía', precio: 12 },
];
const columnas: Columna<Fila>[] = [
  { accessorKey: 'nombre', header: 'Nombre' },
  { accessorKey: 'precio', header: 'Precio', meta: { numerica: true } },
];
const nombres = () => screen.getAllByRole('row').slice(1).map((f) => f.querySelector('td')?.textContent);
const tabla = (extra: Partial<Parameters<typeof DataTable<Fila>>[0]> = {}) => (
  <DataTable columnas={columnas} datos={filas} idDeFila={(f) => String(f.id)} porPagina={2} {...extra} />
);

describe('DataTable — barra y filas (D13)', () => {
  it('busca desde su barra y muestra el contador de resultados', () => {
    render(tabla({ buscar: 'Buscar producto' }));
    expect(screen.getByText('3 resultados')).toBeDefined();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar producto' }), { target: { value: 'buj' } });
    expect(nombres()).toEqual(['Bujía']);
    expect(screen.getByText('1 resultado')).toBeDefined();
  });

  it('cambia el tamaño de página', () => {
    render(tabla());
    fireEvent.change(screen.getByRole('combobox', { name: 'Filas por página' }), { target: { value: '25' } });
    expect(nombres()).toEqual(['Casco', 'Aceite', 'Bujía']);
  });

  it('abre el detalle al pulsar la fila, salvo en controles internos', () => {
    const abrir = vi.fn();
    const conBoton: Columna<Fila>[] = [...columnas, { id: 'acciones', header: '', cell: () => <button type="button">Menú</button> }];
    render(tabla({ columnas: conBoton, alAbrirFila: abrir }));
    fireEvent.click(screen.getByRole('cell', { name: 'Casco' }));
    expect(abrir).toHaveBeenCalledWith(filas[0]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Menú' })[0]);
    expect(abrir).toHaveBeenCalledOnce();
  });

  it('el estado vacío ofrece una acción', () => {
    render(tabla({ datos: [], vacio: 'Sin ventas.', accionVacia: <button type="button">Registrar venta</button> }));
    expect(screen.getByText('Sin ventas.')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Registrar venta' })).toBeDefined();
  });

  it('fija el encabezado dentro de un contenedor desplazable', () => {
    render(tabla());
    expect(document.querySelector('[data-slot="table-header"]')?.className).toContain('sticky');
  });
});

describe('DataTable', () => {
  it('pagina en el cliente', () => {
    render(tabla());
    expect(nombres()).toEqual(['Casco', 'Aceite']);
    expect(screen.getByText('Página 1 de 2')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(nombres()).toEqual(['Bujía']);
  });

  it('ordena al pulsar el encabezado y lo anuncia con aria-sort', () => {
    render(tabla());
    fireEvent.click(screen.getByRole('button', { name: 'Nombre' }));
    expect(nombres()).toEqual(['Aceite', 'Bujía']);
    expect(screen.getByRole('columnheader', { name: 'Nombre' }).getAttribute('aria-sort')).toBe('ascending');
  });

  it('ordena los números por valor, con decimales y negativos', () => {
    const datos = [10.5, -2, 10.25, -10].map((precio, i) => ({ id: i, nombre: String(precio), precio }));
    render(tabla({ datos, porPagina: 10 }));
    fireEvent.click(screen.getByRole('button', { name: 'Precio' }));
    expect(nombres()).toEqual(['-10', '-2', '10.25', '10.5']);
  });

  it('alinea a la derecha las columnas numéricas', () => {
    render(tabla());
    expect(screen.getByRole('cell', { name: '90' }).className).toContain('text-right');
  });

  it('muestra el estado vacío y el de carga', () => {
    const { rerender } = render(tabla({ datos: [], vacio: 'No hay productos.' }));
    expect(screen.getByText('No hay productos.')).toBeDefined();
    rerender(tabla({ datos: [], cargando: true }));
    expect(screen.getByRole('status').textContent).toContain('Cargando');
  });

  it('en cargas rápidas no pinta el esqueleto, y si tarda lo pinta en tono neutro', () => {
    vi.useFakeTimers();
    try {
      const { container } = render(tabla({ datos: [], cargando: true }));
      expect(container.querySelector('[data-slot="skeleton"]')).toBeNull();
      act(() => vi.advanceTimersByTime(400));
      const barra = container.querySelector('[data-slot="skeleton"]');
      expect(barra?.className).toContain('bg-muted');
      expect(barra?.className).not.toContain('bg-accent');
    } finally {
      vi.useRealTimers();
    }
  });

  it('no queda en una página inexistente cuando se reducen los datos', () => {
    const { rerender } = render(tabla());
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    rerender(tabla({ datos: filas.slice(0, 1) }));
    expect(nombres()).toEqual(['Casco']);
  });

  it('al filtrar desde una página posterior muestra las coincidencias', () => {
    const { rerender } = render(tabla());
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    rerender(tabla({ filtro: 'casco' }));
    expect(nombres()).toEqual(['Casco']);
  });

  it('ordena el texto según el español, con tildes en su sitio', () => {
    const datos = ['Zapata', 'Álabe', 'Casco'].map((nombre, id) => ({ id, nombre, precio: 1 }));
    render(tabla({ datos, porPagina: 5 }));
    fireEvent.click(screen.getByRole('button', { name: 'Nombre' }));
    expect(nombres()).toEqual(['Álabe', 'Casco', 'Zapata']);
  });

  it('la casilla de cabecera marca el estado intermedio', () => {
    const { rerender } = render(tabla({ seleccion: { '1': true }, alSeleccionar: vi.fn() }));
    const cabecera = () => screen.getByRole('checkbox', { name: 'Seleccionar la página' });
    expect(cabecera().getAttribute('aria-checked')).toBe('mixed');
    expect(cabecera().querySelector('.lucide-minus')).not.toBeNull();
    rerender(tabla({ seleccion: { '1': true, '2': true }, alSeleccionar: vi.fn() }));
    expect(cabecera().getAttribute('aria-checked')).toBe('true');
  });

  it('selecciona filas cuando se pide', () => {
    const alSeleccionar = vi.fn();
    render(tabla({ seleccion: {}, alSeleccionar }));
    fireEvent.click(screen.getAllByRole('checkbox', { name: 'Seleccionar fila' })[0]);
    expect(alSeleccionar).toHaveBeenCalledWith({ '1': true });
  });
});

describe('DataTable — celdas estables', () => {
  // L36: columnas nuevas en cada render no deben remontar la celda (cerraba el menú «⋯»).
  it('conserva el estado de una celda cuando la pantalla vuelve a renderizar', () => {
    const conCampo = (): Columna<Fila>[] => [{ id: 'nota', header: 'Nota', cell: () => <input aria-label="Nota" /> }];
    const { rerender } = render(tabla({ columnas: conCampo(), porPagina: 1 }));
    const campo = screen.getByRole('textbox', { name: 'Nota' }) as HTMLInputElement;
    fireEvent.change(campo, { target: { value: 'abierto' } });
    rerender(tabla({ columnas: conCampo(), porPagina: 1 }));
    expect(screen.getByRole('textbox', { name: 'Nota' })).toBe(campo);
  });
});
