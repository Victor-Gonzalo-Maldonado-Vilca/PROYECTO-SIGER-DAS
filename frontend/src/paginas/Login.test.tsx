// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AxiosError, type AxiosResponse } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, sesionGuardada } from '../api/cliente';
import Login from './Login';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  sesionGuardada.borrar();
});

const ingresar = () => {
  fireEvent.change(screen.getByLabelText('Usuario'), { target: { value: 'ana' } });
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'clave' } });
  fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
};

describe('Login', () => {
  it('muestra la marca y un título de acceso', () => {
    const { container } = render(<Login alIngresar={vi.fn()} />);
    expect(container.querySelector('[data-slot="app-brand"]')?.textContent).toContain('SIGER');
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeTruthy();
  });

  it('D16: el panel de marca lista las 8 áreas del sistema', () => {
    render(<Login alIngresar={vi.fn()} />);
    const areas = screen.getByRole('list', { name: 'Áreas del sistema' });
    expect([...areas.querySelectorAll('li')].map((li) => li.textContent)).toEqual([
      'Ventas', 'Taller', 'Inventario', 'Clientes y proveedores', 'Facturación', 'Finanzas', 'Personal', 'Seguridad',
    ]);
  });

  it('presenta la marca junto al formulario, sin panel aparte', () => {
    render(<Login alIngresar={vi.fn()} />);
    expect(screen.getByRole('main').querySelector('[data-slot="app-brand"]')).toBeTruthy();
    expect(screen.queryByRole('banner')).toBeNull();
  });

  it('bloquea el botón al enviar, guarda el token y entrega el usuario', async () => {
    let responder: (r: unknown) => void = () => {};
    vi.spyOn(api, 'post').mockReturnValue(new Promise((r) => (responder = r)));
    const alIngresar = vi.fn();
    render(<Login alIngresar={alIngresar} />);
    ingresar();
    expect(screen.getByRole('button', { name: 'Ingresando…' }).hasAttribute('disabled')).toBe(true);
    expect(api.post).toHaveBeenCalledWith('/auth/login', { usuario: 'ana', contrasena: 'clave' });
    responder({ data: { token: 't1', usuario: { rol: 'VENDEDOR' } } });
    await vi.waitFor(() => expect(alIngresar).toHaveBeenCalledWith({ rol: 'VENDEDOR' }));
    expect(sesionGuardada.leer()).toBe('t1');
  });

  it('anuncia el mensaje de error del servidor', async () => {
    const respuesta = { data: { mensaje: 'Credenciales incorrectas' }, status: 401 } as AxiosResponse;
    vi.spyOn(api, 'post').mockRejectedValue(new AxiosError('x', undefined, undefined, undefined, respuesta));
    render(<Login alIngresar={vi.fn()} />);
    ingresar();
    expect((await screen.findByRole('alert')).textContent).toContain('Credenciales incorrectas');
    expect(sesionGuardada.leer()).toBeNull();
  });
});
