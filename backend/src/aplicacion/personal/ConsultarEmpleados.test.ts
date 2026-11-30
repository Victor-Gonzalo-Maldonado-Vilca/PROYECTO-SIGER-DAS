import { describe, expect, it } from 'vitest';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type { DetalleEmpleado } from '../../dominio/personal/Empleado';
import type { ConsultaPersonal } from '../../dominio/personal/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { leerCriterio, leerIdEmpleado } from '../../comunicacion/http/esquemas/empleados';
import { ConsultarEmpleados } from './ConsultarEmpleados';

const ana: DetalleEmpleado = {
  id: 1,
  codigo: 'EMP-0001',
  nombreCompleto: 'Ana Quispe',
  dni: '45678912',
  cargo: 'Mecánico de Taller',
  rol: Rol.MECANICO,
  direccion: 'Av. Ejército 101',
  telefono: '959111222',
  sueldo: 1500.5,
  version: 1,
};

// Consulta falsa que recuerda el criterio recibido.
class ConsultaFalsa implements ConsultaPersonal {
  criterios: Array<string | undefined> = [];
  async listar(criterio?: string) {
    this.criterios.push(criterio);
    return [ana];
  }
  async detalle(id: number) {
    return id === 1 ? ana : null;
  }
}

const gerente: UsuarioAutenticado = { id: 1, usuario: 'gerente', nombreCompleto: 'G', rol: Rol.GERENTE, modulos: [Modulos.PERSONAL] };
const vendedor: UsuarioAutenticado = { ...gerente, rol: Rol.VENDEDOR, modulos: [Modulos.VENTAS] };

describe('ILA-0028 Consultar empleado', () => {
  it('sin criterio lista todos (carga inicial y BTN-16)', async () => {
    const consulta = new ConsultaFalsa();
    await new ConsultarEmpleados(consulta).listar(gerente);
    expect(consulta.criterios).toEqual([undefined]);
  });

  it('con criterio lo normaliza antes de buscar (BTN-13)', async () => {
    const consulta = new ConsultaFalsa();
    await new ConsultarEmpleados(consulta).listar(gerente, '  Mecánico   de ');
    expect(consulta.criterios).toEqual(['Mecánico de']);
  });

  it('MSG-91 si se busca con INP-55 vacío', async () => {
    await expect(new ConsultarEmpleados(new ConsultaFalsa()).listar(gerente, '   ')).rejects.toMatchObject({
      codigo: 'MSG-91',
      message: 'Debe ingresar un criterio de búsqueda válido.',
    });
  });

  it('BTN-42 devuelve el detalle con sueldo y rol', async () => {
    const detalle = await new ConsultarEmpleados(new ConsultaFalsa()).detalle(gerente, 1);
    expect(detalle).toMatchObject({ codigo: 'EMP-0001', sueldo: 1500.5, rol: 'MECANICO', direccion: 'Av. Ejército 101' });
  });

  it('empleado inexistente', async () => {
    await expect(new ConsultarEmpleados(new ConsultaFalsa()).detalle(gerente, 99)).rejects.toMatchObject({
      codigo: 'NO-ENCONTRADO',
    });
  });

  it('exige el permiso del módulo MOD-07', async () => {
    const casoDeUso = new ConsultarEmpleados(new ConsultaFalsa());
    await expect(casoDeUso.listar(vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    await expect(casoDeUso.detalle(vendedor, 1)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});

describe('Lectura de parámetros de MOD-07', () => {
  it.each(['abc', '0', '-3', '1.5', '99999999999'])('rechaza el id %s', (id) => {
    expect(() => leerIdEmpleado(id)).toThrow('El empleado no existe.');
  });

  it('acepta un id válido y toma el primer ?q repetido', () => {
    expect(leerIdEmpleado('12')).toBe(12);
    expect(leerCriterio(['ana', 'luis'])).toBe('ana');
    expect(leerCriterio(undefined)).toBeUndefined();
  });
});
