// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { StatusBadge } from './StatusBadge';

afterEach(cleanup);
const variante = (texto: string) => screen.getByText(texto).getAttribute('data-variant');

describe('StatusBadge', () => {
  it.each([
    ['APROBADA', 'success'],
    ['PENDIENTE', 'warning'],
    ['RECHAZADO', 'danger'],
    ['EN_PROCESO', 'information'],
    ['INACTIVO', 'neutral'],
    ['DESCONOCIDO', 'neutral'],
  ])('%s usa el tono %s', (estado, tono) => {
    render(<StatusBadge estado={estado}>etiqueta</StatusBadge>);
    expect(variante('etiqueta')).toBe(tono);
  });

  it('sin etiqueta muestra el estado en texto, no solo con color', () => {
    render(<StatusBadge estado="POR_ENTREGAR" />);
    expect(screen.getByText('POR ENTREGAR')).toBeDefined();
  });
});
