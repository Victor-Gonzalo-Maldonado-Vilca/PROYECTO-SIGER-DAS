import { beforeEach, describe, expect, it } from 'vitest';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type { FilaCuenta } from '../../dominio/seguridad/Cuenta';
import type { ConsultaCuentas } from '../../dominio/seguridad/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { ConsultarCuentas } from './ConsultarCuentas';

const ana: FilaCuenta = {
  id: 4,
  usuario: 'aquispe',
  nombreCompleto: 'Ana Quispe',
  perfil: 'Mecánico',
  estado: 'ACTIVA',
  codigoEmpleado: 'EMP-0001',
  ultimoIngreso: '2026-11-30T14:05:00.000Z',
  perfilId: 3,
  rolEmpleado: Rol.MECANICO,
  version: 1,
};

// Consulta falsa que recuerda el criterio recibido y filtra como el SELECT.
class ConsultaFalsa implements ConsultaCuentas {
  criterios: Array<string | undefined> = [];
  async listar(criterio?: string) {
    this.criterios.push(criterio);
    const c = criterio?.toLowerCase();
    return [ana].filter((f) => !c || f.usuario.includes(c) || f.nombreCompleto.toLowerCase().includes(c));
  }
  async empleadosSinCuenta() {
    return [];
  }
  async perfiles() {
    return [];
  }
}

const gerente: UsuarioAutenticado = { id: 1, usuario: 'gerente', nombreCompleto: 'G', rol: Rol.GERENTE, modulos: [Modulos.SEGURIDAD] };
const vendedor: UsuarioAutenticado = { ...gerente, id: 2, rol: Rol.VENDEDOR, modulos: [Modulos.VENTAS] };

let consulta: ConsultaFalsa;
let caso: ConsultarCuentas;

beforeEach(() => {
  consulta = new ConsultaFalsa();
  caso = new ConsultarCuentas(consulta);
});

describe('ILA-0068 Consultar cuenta de usuario', () => {
  it('sin criterio (o en blanco) lista todas las cuentas', async () => {
    expect(await caso.listar(gerente)).toEqual([ana]);
    expect(await caso.listar(gerente, '   ')).toEqual([ana]);
    expect(consulta.criterios).toEqual([undefined, undefined]);
  });

  it('la fila trae lo que muestra LBL-40, sin contraseña ni hash (RN-SEG-07)', async () => {
    const [fila] = await caso.listar(gerente, '  Quispe ');
    expect(consulta.criterios).toEqual(['Quispe']);
    expect(Object.keys(fila).sort()).toEqual(
      ['codigoEmpleado', 'estado', 'id', 'nombreCompleto', 'perfil', 'perfilId', 'rolEmpleado', 'ultimoIngreso', 'usuario', 'version'].sort(),
    );
  });

  it('sin coincidencias devuelve la lista vacía (la pantalla muestra MSG-156)', async () => {
    expect(await caso.listar(gerente, 'zzz')).toEqual([]);
  });

  it('rechaza un criterio de más de 120 caracteres', async () => {
    await expect(caso.listar(gerente, 'x'.repeat(121))).rejects.toMatchObject({ codigo: 'VAL-USUARIO' });
  });

  it('solo un perfil con MOD-01 consulta las cuentas', async () => {
    await expect(caso.listar(vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});
