import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BoxIcon, PackageIcon, WrenchIcon } from 'lucide-react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Alerta } from '@/componentes/Alerta';
import { BarraLateral } from '@/componentes/BarraLateral';
import { Dialogo } from '@/componentes/Dialogo';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import type { PantallaNav } from '@/componentes/navegacion';
import { PaletaComandos } from '@/componentes/PaletaComandos';
import { SelectorTema } from '@/componentes/SelectorTema';
import { TablaDatos } from '@/componentes/TablaDatos';
import { TableCell, TableRow } from '@/componentes/ui/table';
import { useTema } from '@/estado/tema';

const pantallas: PantallaNav[] = [
  { clave: 'inventario', titulo: 'Inventario', grupo: 'Inventario', icono: PackageIcon },
  { clave: 'ordenes', titulo: 'Órdenes de servicio', grupo: 'Taller', icono: WrenchIcon },
];

beforeEach(() => {
  localStorage.clear();
  useTema.getState().cambiarTema('claro');
});

describe('SelectorTema', () => {
  it('cambia el tema y marca la opción elegida', async () => {
    render(<SelectorTema />);
    await userEvent.click(screen.getByRole('radio', { name: 'Oscuro' }));
    expect(useTema.getState().tema).toBe('oscuro');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(screen.getByRole('radio', { name: 'Oscuro' }).getAttribute('aria-checked')).toBe('true');
  });
});

describe('BarraLateral', () => {
  it('agrupa por área, marca la pantalla actual y navega', async () => {
    const alNavegar = vi.fn();
    render(
      <BarraLateral
        pantallas={pantallas}
        actual="inventario"
        alNavegar={alNavegar}
        alBuscar={() => {}}
        usuario={{ nombreCompleto: 'Ana Pérez', rol: 'GERENTE' }}
        alSalir={() => {}}
      />,
    );
    expect(screen.getByText('Taller')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Inventario' }).getAttribute('aria-current')).toBe('page');
    await userEvent.click(screen.getByRole('button', { name: 'Órdenes de servicio' }));
    expect(alNavegar).toHaveBeenCalledWith('ordenes');
  });

  it('guarda una pantalla en Favoritos', async () => {
    render(
      <BarraLateral pantallas={pantallas} actual="inventario" alNavegar={() => {}} alBuscar={() => {}} usuario={{ nombreCompleto: 'Ana', rol: 'GERENTE' }} alSalir={() => {}} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Agregar Órdenes de servicio a favoritos' }));
    expect(screen.getByText('Favoritos')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('siger-favoritos') ?? '[]')).toEqual(['ordenes']);
  });

  it('plegada queda en una columna de íconos con la pantalla actual marcada', async () => {
    const alNavegar = vi.fn();
    const alColapsar = vi.fn();
    const alBuscar = vi.fn();
    render(
      <BarraLateral
        compacto
        pantallas={pantallas}
        actual="inventario"
        alNavegar={alNavegar}
        alBuscar={alBuscar}
        usuario={{ nombreCompleto: 'Ana Pérez', rol: 'GERENTE' }}
        alSalir={() => {}}
        alColapsar={alColapsar}
      />,
    );
    expect(screen.queryByText('Taller')).toBeNull();
    expect(screen.queryByRole('button', { name: /favoritos/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Inventario' }).getAttribute('aria-current')).toBe('page');
    await userEvent.click(screen.getByRole('button', { name: 'Órdenes de servicio' }));
    expect(alNavegar).toHaveBeenCalledWith('ordenes');
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(alBuscar).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar menú (Ctrl+\\)' }));
    expect(alColapsar).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeTruthy();
  });
});

describe('PaletaComandos', () => {
  it('se abre con Ctrl+K, filtra y navega a la pantalla', async () => {
    const alNavegar = vi.fn();
    render(<PaletaComandos pantallas={pantallas} alNavegar={alNavegar} alSalir={() => {}} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    await userEvent.keyboard('{Control>}k{/Control}');
    expect(screen.getByRole('dialog')).toBeTruthy();
    await userEvent.type(screen.getByPlaceholderText('Buscar pantallas y acciones…'), 'órden');
    await userEvent.keyboard('{Enter}');
    expect(alNavegar).toHaveBeenCalledWith('ordenes');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('busca por subcadena: "inv" no trae pantallas que solo comparten letras sueltas', async () => {
    render(<PaletaComandos pantallas={[...pantallas, { clave: 'clientes', titulo: 'Clientes', grupo: 'Ventas', icono: BoxIcon }]} alNavegar={() => {}} alSalir={() => {}} />);
    await userEvent.keyboard('{Control>}k{/Control}');
    await userEvent.type(screen.getByPlaceholderText('Buscar pantallas y acciones…'), 'inv');
    expect(screen.queryByRole('option', { name: 'Clientes' })).toBeNull();
    expect(screen.getByRole('option', { name: 'Inventario' })).toBeTruthy();
  });
});

describe('EncabezadoPagina', () => {
  it('muestra el título como h1, la descripción y las acciones', () => {
    render(<EncabezadoPagina icono={BoxIcon} titulo="Inventario" descripcion="Stock de repuestos." acciones={<button>Nuevo</button>} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Inventario' })).toBeTruthy();
    expect(screen.getByText('Stock de repuestos.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Nuevo' })).toBeTruthy();
  });
});

describe('TablaDatos', () => {
  it('muestra el estado vacío cuando no hay filas', () => {
    render(<TablaDatos columnas={['Producto', 'Stock']} vacio={{ titulo: 'Sin productos' }} filas={0}>{null}</TablaDatos>);
    expect(screen.getByRole('columnheader', { name: 'Producto' })).toBeTruthy();
    expect(screen.getByText('Sin productos')).toBeTruthy();
  });

  it('muestra filas de carga mientras carga', () => {
    render(<TablaDatos columnas={['Producto']} cargando filas={0}>{null}</TablaDatos>);
    expect(screen.getByRole('status', { name: 'Cargando' })).toBeTruthy();
  });

  it('pinta las filas recibidas', () => {
    render(
      <TablaDatos columnas={['Producto']} filas={1}>
        <TableRow>
          <TableCell>Bujía</TableCell>
        </TableRow>
      </TablaDatos>,
    );
    expect(screen.getByRole('cell', { name: 'Bujía' })).toBeTruthy();
  });
});

describe('Dialogo', () => {
  it('Dialogo muestra título y avisa al cerrar con Escape', async () => {
    const alCerrar = vi.fn();
    render(<Dialogo titulo="Nueva categoría" alCerrar={alCerrar}>contenido</Dialogo>);
    expect(screen.getByRole('dialog', { name: 'Nueva categoría' })).toBeTruthy();
    await userEvent.keyboard('{Escape}');
    expect(alCerrar).toHaveBeenCalled();
  });
});

describe('Alerta', () => {
  it('un error se anuncia como alerta y el éxito como estado', () => {
    render(
      <>
        <Alerta tono="error">Falló</Alerta>
        <Alerta tono="exito">Listo</Alerta>
      </>,
    );
    expect(screen.getByRole('alert').textContent).toContain('Falló');
    expect(screen.getByRole('status').textContent).toContain('Listo');
  });
});
