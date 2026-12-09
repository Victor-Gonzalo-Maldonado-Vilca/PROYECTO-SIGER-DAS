import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/cliente';
import type { Rol } from '../tipos';
import Inventario from './Inventario';

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));
const { toast } = await import('sonner');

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

  it('abre con el h1 "Inventario" y el botón de alta estándar del gerente', async () => {
    montar('GERENTE');

    expect(screen.getByRole('heading', { level: 1, name: 'Inventario' })).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Nuevo producto' })).toBeTruthy();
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

const PRODUCTO = {
  id: 1,
  codigo: 'REP-1',
  nombre: 'Bujía NGK',
  descripcion: null,
  categoriaId: 2,
  categoria: 'Motor',
  tipoProducto: 'REPUESTO',
  tipoCategoria: 'REPUESTOS',
  codigoBarras: null,
  stockActual: 6,
  stockMinimo: 3,
  semaforo: 'VERDE',
  precioVenta: 12.5,
};
const CATEGORIA = { id: 2, nombre: 'Motor', tipo: 'REPUESTOS', subcategoria: 'REPUESTO', descripcion: null, version: 1, productos: 1 };
const KARDEX = {
  producto: PRODUCTO,
  movimientos: [
    { id: 1, fecha: '2026-03-01T10:00:00.000Z', tipo: 'ENTRADA', cantidad: 6, stockResultante: 6, destinoTipo: null, destino: null, ordenServicio: null, observacion: 'Guía 001', usuario: 'gerente' },
  ],
};
const respuesta = <T,>(data: T) => ({ data }) as AxiosResponse<T>;

describe('Inventario: acciones de fila, diálogos y toasts', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/inventario/productos') return respuesta([PRODUCTO]);
      if (url === '/inventario/categorias') return respuesta([CATEGORIA]);
      if (url === '/inventario/productos/1/kardex') return respuesta(KARDEX);
      return respuesta([]);
    });
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.mocked(toast.success).mockClear();
  });

  const abrirMenu = async (usuario: ReturnType<typeof userEvent.setup>, nombre: string) => {
    await screen.findByText(nombre);
    await usuario.click(screen.getByRole('button', { name: `Acciones de ${nombre}` }));
  };

  it('el semáforo de la tabla usa los nombres del requisito (LBL-33): Verde, no Óptimo', async () => {
    montar('GERENTE');
    await screen.findByText('Bujía NGK');
    expect(screen.getByText('Verde')).toBeTruthy();
    expect(screen.queryByText('Óptimo')).toBeNull();
  });

  it('el menú de la fila ofrece Ver kardex, Registrar entrada y Registrar salida', async () => {
    const usuario = userEvent.setup();
    montar('GERENTE');
    await abrirMenu(usuario, 'Bujía NGK');

    expect(await screen.findByRole('menuitem', { name: 'Ver kardex' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Registrar entrada' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Registrar salida' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Kardex' })).toBeNull();
  });

  it('el vendedor solo ve Ver kardex y Registrar salida en el menú', async () => {
    const usuario = userEvent.setup();
    montar('VENDEDOR');
    await abrirMenu(usuario, 'Bujía NGK');

    expect(await screen.findByRole('menuitem', { name: 'Registrar salida' })).toBeTruthy();
    expect(screen.queryByRole('menuitem', { name: 'Registrar entrada' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Nuevo producto' })).toBeNull();
  });

  it('el kardex se abre en un diálogo con la tabla de movimientos', async () => {
    const usuario = userEvent.setup();
    montar('GERENTE');
    await abrirMenu(usuario, 'Bujía NGK');
    await usuario.click(await screen.findByRole('menuitem', { name: 'Ver kardex' }));

    const dialogo = await screen.findByRole('dialog', { name: 'Kardex de Bujía NGK' });
    expect(within(dialogo).getByText('Guía 001')).toBeTruthy();
    expect(within(dialogo).getByText('+6')).toBeTruthy();
  });

  it('"Nuevo producto" abre el diálogo de entrada con el producto nuevo activado', async () => {
    const usuario = userEvent.setup();
    montar('GERENTE');
    await usuario.click(await screen.findByRole('button', { name: 'Nuevo producto' }));

    const dialogo = await screen.findByRole('dialog', { name: 'Entrada de producto al almacén' });
    expect(within(dialogo).getByRole('switch', { name: 'Es producto nuevo' }).getAttribute('aria-checked')).toBe('true');
    expect(within(dialogo).getByLabelText('Nombre')).toBeTruthy();
  });

  it('el éxito de la entrada muestra un toast y cierra el diálogo', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue(respuesta({ mensaje: 'Entrada registrada correctamente.' }));
    const usuario = userEvent.setup();
    montar('GERENTE');
    await abrirMenu(usuario, 'Bujía NGK');
    await usuario.click(await screen.findByRole('menuitem', { name: 'Registrar entrada' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Entrada de producto al almacén' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Registrar entrada' }));

    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith('Entrada registrada correctamente.'));
    expect(post).toHaveBeenCalledWith('/inventario/entradas', expect.objectContaining({ productoId: '1', esNuevo: false }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('en Categorías, "Nueva categoría" abre un diálogo y la fila tiene su menú con Editar y Eliminar', async () => {
    const usuario = userEvent.setup();
    montar('GERENTE');
    await usuario.click(await screen.findByRole('tab', { name: 'Categorías' }));
    expect(screen.queryByRole('button', { name: 'Nuevo producto' })).toBeNull();

    await usuario.click(await screen.findByRole('button', { name: 'Nueva categoría' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Nueva categoría' });
    expect(within(dialogo).getByLabelText('Nombre')).toBeTruthy();
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));

    await usuario.click(await screen.findByRole('button', { name: 'Acciones de Motor' }));
    expect(await screen.findByRole('menuitem', { name: 'Editar' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Eliminar' })).toBeTruthy();
  });

  it('Eliminar categoría pide confirmación en un alertdialog y muestra el toast', async () => {
    const baja = vi.spyOn(api, 'delete').mockResolvedValue(respuesta({ mensaje: 'Categoría eliminada.' }));
    const usuario = userEvent.setup();
    montar('GERENTE');
    await usuario.click(await screen.findByRole('tab', { name: 'Categorías' }));
    await usuario.click(await screen.findByRole('button', { name: 'Acciones de Motor' }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Eliminar' }));

    const dialogo = await screen.findByRole('alertdialog', { name: 'Eliminar categoría' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Eliminar definitivamente' }));

    await vi.waitFor(() => expect(baja).toHaveBeenCalledWith('/inventario/categorias/2'));
    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith('Categoría eliminada.'));
  });
});
