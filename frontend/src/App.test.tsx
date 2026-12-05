// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, sesionGuardada } from './api/cliente';
import App from './App';
import { useSesion } from './estado/sesion';
import type { Usuario } from './tipos';

const vendedor = {
  nombreCompleto: 'Ana Torres',
  rol: 'VENDEDOR',
  modulos: ['MOD-04', 'MOD-02', 'MOD-05'],
} as Usuario;
const gerente = {
  nombreCompleto: 'Luis Rojas',
  rol: 'GERENTE',
  modulos: ['MOD-01', 'MOD-02', 'MOD-03', 'MOD-04', 'MOD-05', 'MOD-06', 'MOD-07', 'MOD-08', 'MOD-09'],
} as Usuario;

beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  sesionGuardada.borrar();
  document.cookie = 'sidebar_state=; path=/; max-age=0';
  window.innerWidth = 1024;
  useSesion.setState({ usuario: null });
});

// Las pantallas quedan cargando: solo se prueba el contenedor.
async function abrirComo(usuario: Usuario) {
  sesionGuardada.guardar('token');
  vi.spyOn(api, 'get').mockImplementation((url: string) =>
    url === '/auth/yo' ? Promise.resolve({ data: usuario }) : new Promise(() => {}),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <App />
    </QueryClientProvider>,
  );
  return within(await screen.findByRole('navigation', { name: 'Menú principal' }));
}

const ruta = () => screen.getByRole('navigation', { name: 'Ruta de navegación' }).textContent;

describe('App: contenedor principal', () => {
  it('muestra al vendedor solo las áreas y pantallas de sus módulos', async () => {
    const menu = await abrirComo(vendedor);
    expect(menu.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Venta de motos',
      'Proformas',
      'Órdenes de servicio',
      'Conformidad de servicio',
      'Clientes',
    ]);
    expect(menu.getByText('Ventas')).toBeTruthy();
    expect(menu.queryByText('Seguridad')).toBeNull();
    expect(menu.queryByRole('button', { name: 'Vincular comprobante' })).toBeNull();
  });

  it('muestra al gerente las pantallas exclusivas de su rol', async () => {
    const menu = await abrirComo(gerente);
    expect(menu.getAllByRole('button')).toHaveLength(19);
    expect(menu.getByRole('button', { name: 'Sueldos' })).toBeTruthy();
    expect(menu.getByRole('button', { name: 'Datos fiscales' })).toBeTruthy();
  });

  it('marca la pantalla activa y actualiza la ruta al navegar', async () => {
    const menu = await abrirComo(vendedor);
    expect(ruta()).toContain('Ventas');
    expect(menu.getByRole('button', { name: 'Venta de motos' }).getAttribute('aria-current')).toBe('page');

    fireEvent.click(menu.getByRole('button', { name: 'Clientes' }));
    expect(ruta()).toContain('Clientes y proveedores');
    expect(menu.getByRole('button', { name: 'Clientes' }).getAttribute('aria-current')).toBe('page');
    expect(menu.getByRole('button', { name: 'Venta de motos' }).getAttribute('aria-current')).toBeNull();
  });

  it('busca con Ctrl+K solo entre las pantallas permitidas y abre la elegida', async () => {
    await abrirComo(vendedor);
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const dialogo = within(await screen.findByRole('dialog'));
    expect(dialogo.getAllByRole('option')).toHaveLength(5);
    expect(dialogo.queryByRole('option', { name: 'Sueldos' })).toBeNull();

    fireEvent.click(dialogo.getByRole('option', { name: 'Proformas' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(ruta()).toContain('Proformas');
  });

  it('no abre la búsqueda mientras hay un modal abierto', async () => {
    await abrirComo(vendedor);
    const modal = document.body.appendChild(document.createElement('div'));
    modal.className = 'fondo-modal';
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(screen.queryByRole('dialog')).toBeNull();
    modal.remove();
  });

  it('permite saltar al contenido y deja el encabezado fuera de él', async () => {
    await abrirComo(vendedor);
    const principal = screen.getByRole('main');
    expect(screen.getByRole('link', { name: 'Saltar al contenido' }).getAttribute('href')).toBe(`#${principal.id}`);
    expect(principal.querySelector('header')).toBeNull();
    expect(screen.getByRole('banner')).toBeTruthy();
  });

  it('anuncia el atajo, contiene el scroll y agrupa las acciones del usuario', async () => {
    await abrirComo(vendedor);
    expect(screen.getByRole('button', { name: /Buscar pantalla/ }).getAttribute('aria-keyshortcuts')).toBe('Control+K Meta+K');
    expect(document.querySelector('[data-slot="sidebar-content"]')?.className).toContain('overscroll-contain');
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    await screen.findByRole('dialog');
    expect(document.querySelector('[data-slot="command-list"]')?.className).toContain('overscroll-contain');
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.keyDown(screen.getByRole('button', { name: /Ana Torres/ }), { key: 'Enter' });
    const salir = await screen.findByRole('menuitem', { name: 'Salir' });
    expect(salir.closest('[data-slot="dropdown-menu-group"]')).toBeTruthy();
  });

  it('abre la búsqueda sin animación porque se usa con el teclado', async () => {
    await abrirComo(vendedor);
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    await screen.findByRole('dialog');
    for (const parte of ['dialog-content', 'dialog-overlay']) {
      expect(document.querySelector(`[data-slot="${parte}"]`)?.className, parte).not.toMatch(/animate-|zoom-|fade-/);
    }
  });

  const estadoMenu = () => document.querySelector('[data-slot="sidebar"][data-state]')?.getAttribute('data-state');

  it('usa el menú compacto por defecto en tablet y expandido en escritorio', async () => {
    window.innerWidth = 900;
    await abrirComo(vendedor);
    expect(estadoMenu()).toBe('collapsed');
    cleanup();
    window.innerWidth = 1280;
    await abrirComo(vendedor);
    expect(estadoMenu()).toBe('expanded');
  });

  it('recuerda la última elección del menú por encima del tamaño de pantalla', async () => {
    window.innerWidth = 1280;
    await abrirComo(vendedor);
    fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
    cleanup();
    await abrirComo(vendedor);
    expect(estadoMenu()).toBe('collapsed');
  });

  it('cierra sesión desde el menú de usuario', async () => {
    await abrirComo(vendedor);
    fireEvent.keyDown(screen.getByRole('button', { name: /Ana Torres/ }), { key: 'Enter' });
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Salir' }));
    expect(await screen.findByRole('button', { name: 'Ingresar' })).toBeTruthy();
    expect(sesionGuardada.leer()).toBeNull();
  });
});
