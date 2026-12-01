import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion, ErrorConflicto } from '../../dominio/compartido/errores';
import type { DetalleEmpleado } from '../../dominio/personal/Empleado';
import type { RepositorioPersonal } from '../../dominio/personal/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { ActualizarEmpleado } from './ActualizarEmpleado';

// Base falsa: los cambios solo se confirman si el caso de uso termina sin error (COMMIT/ROLLBACK).
class BaseFalsa {
  empleados: DetalleEmpleado[] = [
    {
      id: 1,
      codigo: 'EMP-0001',
      nombreCompleto: 'Ana Quispe',
      dni: '45678912',
      cargo: 'Mecánico de Taller',
      rol: Rol.MECANICO,
      direccion: 'Av. Ejército 101',
      telefono: '959111222',
      sueldo: 1500,
      version: 1,
    },
  ];
  cambiosDeSueldo = 0;
  auditoria: EntradaAuditoria[] = [];
}

class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = {
      empleados: this.bd.empleados.map((e) => ({ ...e })),
      cambiosDeSueldo: this.bd.cambiosDeSueldo,
      auditoria: [...this.bd.auditoria],
    };
    const buscar = (id: number) => tx.empleados.find((e) => e.id === id);
    const personal: Partial<RepositorioPersonal> = {
      bloquear: async (id) => (buscar(id) ? { ...buscar(id)! } : null),
      actualizar: async (id, d) => {
        const e = buscar(id)!;
        Object.assign(e, d, { version: e.version + 1 });
        return e.version;
      },
      actualizarSueldoVigente: async (id, monto) => {
        buscar(id)!.sueldo = monto;
        tx.cambiosDeSueldo += 1;
      },
    };
    const resultado = await trabajo({
      personal: personal as RepositorioPersonal,
      auditoria: { registrar: async (e) => void tx.auditoria.push(e) },
    } as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const gerente: UsuarioAutenticado = { id: 1, usuario: 'gerente', nombreCompleto: 'G', rol: Rol.GERENTE, modulos: [Modulos.PERSONAL] };
const vendedor: UsuarioAutenticado = { ...gerente, rol: Rol.VENDEDOR, modulos: [Modulos.VENTAS] };

const cambios = { direccion: 'Calle Nueva 5', telefono: '958 000 111', cargo: 'Jefe de Taller', sueldo: '1800', version: 1 };

let bd: BaseFalsa;
let actualizar: ActualizarEmpleado;

beforeEach(() => {
  bd = new BaseFalsa();
  actualizar = new ActualizarEmpleado(new UnidadDeTrabajoFalsa(bd));
});

describe('ILA-0029 Actualizar empleado', () => {
  it('actualiza dirección, teléfono, cargo y sueldo vigente, sube la versión y responde MSG-92', async () => {
    const r = await actualizar.ejecutar(1, cambios, gerente);
    expect(r).toEqual({ codigo: 'MSG-92', mensaje: 'Los datos del empleado han sido actualizados exitosamente.', version: 2 });
    expect(bd.empleados[0]).toMatchObject({
      direccion: 'Calle Nueva 5',
      telefono: '958000111',
      cargo: 'Jefe de Taller',
      sueldo: 1800,
    });
    expect(bd.auditoria[0]).toMatchObject({ accion: 'ACTUALIZAR_EMPLEADO', entidadId: 1 });
  });

  it('nombre, DNI y rol no cambian aunque lleguen en la solicitud (RN-PER-04)', async () => {
    await actualizar.ejecutar(1, { ...cambios, nombreCompleto: 'Otro', dni: '11111111', rol: 'GERENTE' }, gerente);
    expect(bd.empleados[0]).toMatchObject({ nombreCompleto: 'Ana Quispe', dni: '45678912', rol: 'MECANICO' });
  });

  it('si el sueldo no cambia no toca el sueldo vigente', async () => {
    await actualizar.ejecutar(1, { ...cambios, sueldo: 1500 }, gerente);
    expect(bd.cambiosDeSueldo).toBe(0);
  });

  it.each([
    ['direccion', 'Dirección'],
    ['telefono', 'Teléfono'],
    ['cargo', 'Cargo'],
    ['sueldo', 'Sueldo'],
  ])('MSG-85 si %s está vacío, sin cambios', async (campo, etiqueta) => {
    await expect(actualizar.ejecutar(1, { ...cambios, [campo]: '' }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-85',
      campo,
      message: `El campo ${etiqueta} es obligatorio. Por favor, complételo para continuar.`,
    });
    expect(bd.empleados[0].version).toBe(1);
  });

  it.each(['0', '-50', 'mil'])('MSG-87 con sueldo %s', async (sueldo) => {
    await expect(actualizar.ejecutar(1, { ...cambios, sueldo }, gerente)).rejects.toMatchObject({ codigo: 'MSG-87' });
  });

  it('detecta que otro usuario lo modificó antes (bloqueo optimista)', async () => {
    await expect(actualizar.ejecutar(1, { ...cambios, version: 7 }, gerente)).rejects.toBeInstanceOf(ErrorConflicto);
    expect(bd.empleados[0]).toMatchObject({ version: 1, cargo: 'Mecánico de Taller' });
  });

  it('empleado inexistente', async () => {
    await expect(actualizar.ejecutar(99, cambios, gerente)).rejects.toMatchObject({ codigo: 'NO-ENCONTRADO' });
  });

  it('exige el permiso del módulo MOD-07', async () => {
    await expect(actualizar.ejecutar(1, cambios, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});
