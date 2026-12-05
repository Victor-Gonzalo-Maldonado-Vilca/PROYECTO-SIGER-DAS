// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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
