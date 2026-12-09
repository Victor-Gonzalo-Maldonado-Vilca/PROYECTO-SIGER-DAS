import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, sesionGuardada } from '../api/cliente';
import Login from './Login';

vi.mock('../api/cliente', () => ({
  api: { post: vi.fn() },
  sesionGuardada: { guardar: vi.fn() },
  leerErrorApi: (e: { mensaje?: string }) => ({ mensaje: e.mensaje ?? 'Ocurrió un error inesperado.' }),
}));

const usuario = { id: 1, usuario: 'ana', nombre: 'Ana Quispe' };

async function escribirCredenciales() {
  await userEvent.type(screen.getByLabelText('Usuario'), 'ana');
  await userEvent.type(screen.getByLabelText('Contraseña'), 'secreta');
}

beforeEach(() => {
  vi.mocked(api.post).mockReset();
  vi.mocked(sesionGuardada.guardar).mockReset();
});

describe('Login', () => {
  it('ingresa: guarda el token y avisa con el usuario', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { token: 'tok', usuario } });
    const alIngresar = vi.fn();
    render(<Login alIngresar={alIngresar} />);
    await escribirCredenciales();
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    await waitFor(() => expect(alIngresar).toHaveBeenCalledWith(usuario));
    expect(api.post).toHaveBeenCalledWith('/auth/login', { usuario: 'ana', contrasena: 'secreta' });
    expect(sesionGuardada.guardar).toHaveBeenCalledWith('tok');
  });

  it('muestra el mensaje del backend cuando falla y no ingresa', async () => {
    vi.mocked(api.post).mockRejectedValue({ mensaje: 'Usuario o contraseña incorrectos.' });
    const alIngresar = vi.fn();
    render(<Login alIngresar={alIngresar} />);
    await escribirCredenciales();
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('Usuario o contraseña incorrectos.');
    expect(alIngresar).not.toHaveBeenCalled();
    expect(sesionGuardada.guardar).not.toHaveBeenCalled();
  });

  it('deshabilita el botón y dice "Ingresando…" mientras envía', async () => {
    vi.mocked(api.post).mockReturnValue(new Promise(() => {}));
    render(<Login alIngresar={vi.fn()} />);
    await escribirCredenciales();
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    const boton = await screen.findByRole('button', { name: /Ingresando/ });
    expect(boton.hasAttribute('disabled')).toBe(true);
    expect(boton.textContent).toContain('Ingresando…');
  });

  it('el botón de ojo alterna el tipo del campo de contraseña', async () => {
    render(<Login alIngresar={vi.fn()} />);
    const campo = screen.getByLabelText('Contraseña');
    expect(campo.getAttribute('type')).toBe('password');
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(campo.getAttribute('type')).toBe('text');
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect(campo.getAttribute('type')).toBe('password');
  });

  it('no muestra el texto de diseño y sí el selector de tema', () => {
    render(<Login alIngresar={vi.fn()} />);
    expect(screen.queryByText(/Vista de diseño/)).toBeNull();
    expect(screen.getByRole('radio', { name: 'Oscuro' })).toBeTruthy();
    expect(screen.getByText('¿Sin acceso? Pide tu cuenta al administrador.')).toBeTruthy();
  });
});
