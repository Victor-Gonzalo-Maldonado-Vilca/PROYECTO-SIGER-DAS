import { describe, expect, it } from 'vitest';
import { soles } from './formato';

// S27: un solo formato de montos en toda la interfaz.
describe('soles', () => {
  it('usa separador de miles y dos decimales', () => {
    expect(soles(5490)).toBe('S/ 5,490.00');
    expect(soles(1234567.5)).toBe('S/ 1,234,567.50');
  });

  it('redondea a dos decimales y conserva el cero y el signo', () => {
    expect(soles(0)).toBe('S/ 0.00');
    expect(soles(12.345)).toBe('S/ 12.35');
    expect(soles(-80)).toBe('S/ -80.00');
  });
});
