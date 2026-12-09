import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './button';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from './select';
import { Spinner } from './spinner';
import { Switch } from './switch';

// S1, S5: átomos de shadcn adaptados a DESIGN.md.

describe('Button', () => {
  it('es type="button" por defecto para no enviar formularios sin querer', () => {
    render(<Button>Guardar</Button>);
    expect(screen.getByRole('button', { name: 'Guardar' }).getAttribute('type')).toBe('button');
  });

  it('respeta type="submit" y aplica la variante', () => {
    render(
      <Button type="submit" variant="destructive">
        Eliminar
      </Button>,
    );
    const boton = screen.getByRole('button', { name: 'Eliminar' });
    expect(boton.getAttribute('type')).toBe('submit');
    expect(boton.className).toContain('bg-destructive');
  });

  it('en carga compone Spinner, texto de la acción y disabled', () => {
    render(
      <Button disabled>
        <Spinner data-icon="inline-start" />
        Guardando…
      </Button>,
    );
    expect(screen.getByRole('button', { name: /Guardando…/ })).toHaveProperty('disabled', true);
    expect(screen.getByRole('status', { name: 'Cargando' })).toBeTruthy();
  });

  it('con asChild presta sus estilos a un enlace', () => {
    render(
      <Button asChild variant="link">
        <a href="/inventario">Ver inventario</a>
      </Button>,
    );
    const enlace = screen.getByRole('link', { name: 'Ver inventario' });
    expect(enlace.getAttribute('type')).toBeNull();
    expect(enlace.className).toContain('text-link');
  });
});

describe('Select', () => {
  it('abre y elige una opción', async () => {
    const usuario = userEvent.setup();
    const alCambiar = vi.fn();
    render(
      <Select onValueChange={alCambiar}>
        <SelectTrigger aria-label="Destino">
          <SelectValue placeholder="Elige un destino" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="mecanico">Mecánico</SelectItem>
            <SelectItem value="cliente">Cliente</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>,
    );
    await usuario.click(screen.getByRole('combobox', { name: 'Destino' }));
    await usuario.click(await screen.findByRole('option', { name: 'Cliente' }));
    expect(alCambiar).toHaveBeenCalledWith('cliente');
    expect(screen.getByRole('combobox', { name: 'Destino' }).textContent).toContain('Cliente');
  });
});

describe('Switch', () => {
  it('alterna su estado', async () => {
    const usuario = userEvent.setup();
    render(<Switch aria-label="Es producto nuevo" />);
    const interruptor = screen.getByRole('switch', { name: 'Es producto nuevo' });
    expect(interruptor.getAttribute('aria-checked')).toBe('false');
    await usuario.click(interruptor);
    expect(interruptor.getAttribute('aria-checked')).toBe('true');
  });
});
