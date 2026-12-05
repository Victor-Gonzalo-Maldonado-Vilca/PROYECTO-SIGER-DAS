// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DetailList, DetailSheet, FormSheet } from './SidePanel';

afterEach(cleanup);

describe('FormSheet', () => {
  it('es un panel lateral con título, envía el formulario y cancela', () => {
    const enviar = vi.fn();
    const cerrar = vi.fn();
    render(
      <FormSheet abierto titulo="Nuevo cliente" etiquetaEnviar="Guardar cliente" alEnviar={enviar} alCerrar={cerrar}>
        <input aria-label="Nombre" />
      </FormSheet>,
    );
    const panel = screen.getByRole('dialog', { name: 'Nuevo cliente' });
    expect(panel.getAttribute('data-slot')).toBe('sheet-content');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cliente' }));
    expect(enviar).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(cerrar).toHaveBeenCalledOnce();
  });

  it('mientras guarda no se cierra y el botón queda deshabilitado', () => {
    const cerrar = vi.fn();
    render(
      <FormSheet abierto ocupado titulo="Nuevo cliente" etiquetaEnviar="Guardar cliente" alEnviar={vi.fn()} alCerrar={cerrar}>
        <input aria-label="Nombre" />
      </FormSheet>,
    );
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(cerrar).not.toHaveBeenCalled();
    expect((screen.getByRole('button', { name: /Guardando/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('DetailSheet', () => {
  it('muestra los datos en solo lectura como lista de términos', () => {
    render(
      <DetailSheet abierto titulo="Venta V-001" alCerrar={vi.fn()}>
        <DetailList datos={[{ etiqueta: 'Cliente', valor: 'Ana Pérez' }, { etiqueta: 'Total', valor: 'S/ 100.00' }]} />
      </DetailSheet>,
    );
    expect(screen.getByRole('dialog', { name: 'Venta V-001' })).toBeDefined();
    expect(screen.getAllByRole('term').map((t) => t.textContent)).toEqual(['Cliente', 'Total']);
    expect(screen.getAllByRole('definition').map((d) => d.textContent)).toEqual(['Ana Pérez', 'S/ 100.00']);
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});
