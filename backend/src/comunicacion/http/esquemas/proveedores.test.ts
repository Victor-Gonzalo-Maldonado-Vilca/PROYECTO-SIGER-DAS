import { describe, expect, it } from 'vitest';
import { leerCuerpoProveedor, leerIdProveedor } from './proveedores';

describe('esquemas de proveedores', () => {
  it('rechaza un tipo inválido indicando el campo', () => {
    expect(() => leerCuerpoProveedor({ nombre: ['a'] })).toThrow(
      expect.objectContaining({ codigo: 'VAL-PROVEEDOR', campo: 'nombre' }),
    );
  });

  it('convierte el id numérico', () => {
    expect(leerIdProveedor('7')).toBe(7);
  });

  it.each(['abc', '0', '-3', '1.5', '99999999999'])('rechaza el id %s sin consultar', (id) => {
    expect(() => leerIdProveedor(id)).toThrow(
      expect.objectContaining({ codigo: 'NO-ENCONTRADO', message: 'El proveedor seleccionado no existe en el sistema.' }),
    );
  });
});
