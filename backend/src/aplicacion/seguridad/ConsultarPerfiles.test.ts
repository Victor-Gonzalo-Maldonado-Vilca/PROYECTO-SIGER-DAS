import { describe, expect, it } from 'vitest';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type { ConsultaPerfiles } from '../../dominio/seguridad/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { ConsultarPerfiles } from './ConsultarPerfiles';

const criterios: Array<string | undefined> = [];
const consulta: ConsultaPerfiles = {
  listar: async (criterio) => {
    criterios.push(criterio);
    return [];
  },
  modulos: async () => [],
};
const consultar = new ConsultarPerfiles(consulta);
const gerente: UsuarioAutenticado = { id: 1, usuario: 'gerente', nombreCompleto: 'G', rol: Rol.GERENTE, modulos: [Modulos.SEGURIDAD] };
const vendedor: UsuarioAutenticado = { ...gerente, id: 2, rol: Rol.VENDEDOR, modulos: [Modulos.VENTAS] };

describe('ILA-0032 Consultar perfiles de permisos', () => {
  it('sin criterio lista todos; con criterio lo envía recortado y con espacios simples', async () => {
    criterios.length = 0;
    await consultar.listar(gerente);
    await consultar.listar(gerente, '  mecánico   jefe ');
    expect(criterios).toEqual([undefined, 'mecánico jefe']);
  });

  it('BTN-13 con INP-58 vacío detiene la búsqueda (ESP-0032 paso 2)', async () => {
    await expect(consultar.listar(gerente, '   ')).rejects.toMatchObject({
      codigo: 'CRITERIO-VACIO',
      message: 'Debe ingresar un criterio de búsqueda válido.',
      campo: 'criterio',
    });
  });

  it('limita la longitud del criterio', async () => {
    await expect(consultar.listar(gerente, 'x'.repeat(121))).rejects.toMatchObject({ codigo: 'VAL-PERFIL' });
  });

  it('exige el módulo MOD-01', async () => {
    await expect(consultar.listar(vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});
