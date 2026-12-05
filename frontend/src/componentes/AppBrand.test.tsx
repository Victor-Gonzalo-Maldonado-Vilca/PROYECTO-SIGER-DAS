// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MARCA } from '@/config/marca';
import { AppBrand } from './AppBrand';

afterEach(cleanup);

describe('AppBrand', () => {
  it('muestra el nombre y la descripción del producto en la variante completa', () => {
    const { container } = render(<AppBrand />);
    expect(screen.getByText('SIGER')).toBeDefined();
    expect(screen.getByText('Sistema Integral de Gestión Rider')).toBeDefined();
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('en la variante compacta deja el nombre solo para lectores de pantalla', () => {
    render(<AppBrand variante="compacta" />);
    expect(screen.getByText(MARCA.nombre).closest('.sr-only')).not.toBeNull();
    expect(screen.queryByText(MARCA.descripcion)).toBeNull();
  });
});
