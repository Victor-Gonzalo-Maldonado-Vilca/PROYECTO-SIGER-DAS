import { describe, expect, it } from 'vitest';
import { ErrorDominio } from '../compartido/errores';
import { calcularSemaforo, validarCantidad, validarCategoria, validarProductoNuevo } from './Inventario';

const codigo = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    if (e instanceof ErrorDominio) return e.codigo;
    throw e;
  }
  return null;
};

describe('validarCategoria (CU-INV-01 paso 9, RN-INV-01 y RN-INV-03)', () => {
  it('exige nombre (MSG-103) y tipo (MSG-104)', () => {
    expect(codigo(() => validarCategoria({ nombre: ' ', tipo: 'MOTOS' }))).toBe('MSG-103');
    expect(codigo(() => validarCategoria({ nombre: 'Frenos', tipo: '' }))).toBe('MSG-104');
  });

  it('exige subcategoría en Repuestos y Accesorios (MSG-105)', () => {
    expect(codigo(() => validarCategoria({ nombre: 'Frenos', tipo: 'REPUESTOS' }))).toBe('MSG-105');
    expect(validarCategoria({ nombre: 'Frenos', tipo: 'repuestos', subcategoria: 'repuesto' })).toMatchObject({
      tipo: 'REPUESTOS',
      subcategoria: 'REPUESTO',
    });
  });

  it('limpia la subcategoría en Motos y Servicios de Taller', () => {
    expect(validarCategoria({ nombre: 'Afinamiento', tipo: 'SERVICIOS_TALLER', subcategoria: 'REPUESTO' }).subcategoria).toBeNull();
  });
});

describe('validarProductoNuevo y validarCantidad (CU-INV-04)', () => {
  it('exige nombre y categoría (MSG-162)', () => {
    expect(codigo(() => validarProductoNuevo({ nombre: '', categoriaId: 1 }))).toBe('MSG-162');
    expect(codigo(() => validarProductoNuevo({ nombre: 'Bujía', categoriaId: '' }))).toBe('MSG-162');
  });

  it('valida el stock mínimo (MSG-134) y lo deja vacío si no se ingresa', () => {
    expect(codigo(() => validarProductoNuevo({ nombre: 'Bujía', categoriaId: 1, stockMinimo: '-1' }))).toBe('MSG-134');
    expect(validarProductoNuevo({ nombre: 'Bujía', categoriaId: 1, stockMinimo: '' }).stockMinimo).toBeNull();
  });

  it('solo acepta cantidades enteras mayores que cero (MSG-163)', () => {
    for (const v of ['', '0', '-3', '2.5', 'abc']) expect(codigo(() => validarCantidad(v))).toBe('MSG-163');
    expect(validarCantidad('7')).toBe(7);
  });
});

describe('calcularSemaforo (CU-INV-08 paso 3)', () => {
  it('clasifica según el umbral y el margen de holgura', () => {
    expect(calcularSemaforo(5, null)).toBe('SIN_CONFIGURAR');
    expect(calcularSemaforo(4, 4)).toBe('ROJO');
    expect(calcularSemaforo(0, 0)).toBe('ROJO');
    expect(calcularSemaforo(6, 4)).toBe('AMBAR');
    expect(calcularSemaforo(7, 4)).toBe('VERDE');
  });
});
