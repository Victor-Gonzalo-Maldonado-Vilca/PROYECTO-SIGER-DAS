import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type { DatosEmpleado } from '../../dominio/personal/Empleado';
import type { RepositorioPersonal } from '../../dominio/personal/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { RegistrarEmpleado } from './RegistrarEmpleado';

// Base falsa: los cambios solo se confirman si el caso de uso termina sin error (COMMIT/ROLLBACK).
class BaseFalsa {
  empleados: Array<DatosEmpleado & { id: number; codigo: string }> = [];
  sueldos: Array<{ empleadoId: number; monto: number; vigente: boolean }> = [];
  auditoria: EntradaAuditoria[] = [];
  fallarSueldo = false;
}

class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { empleados: [...this.bd.empleados], sueldos: [...this.bd.sueldos], auditoria: [...this.bd.auditoria] };
    const personal: Partial<RepositorioPersonal> = {
      existeDni: async (dni) => tx.empleados.some((e) => e.dni === dni),
      registrar: async (d) => {
        const id = tx.empleados.length + 1;
        const codigo = `EMP-${String(id).padStart(4, '0')}`;
        tx.empleados.push({ ...d, id, codigo });
        return { id, codigo };
      },
      registrarSueldoVigente: async (empleadoId, monto) => {
        if (this.bd.fallarSueldo) throw new Error('fallo técnico');
        tx.sueldos.push({ empleadoId, monto, vigente: true });
        return tx.sueldos.length;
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

const gerente: UsuarioAutenticado = {
  id: 1,
  usuario: 'gerente',
  nombreCompleto: 'Gerente',
  rol: Rol.GERENTE,
  modulos: [Modulos.PERSONAL],
};
const vendedor: UsuarioAutenticado = { ...gerente, id: 2, rol: Rol.VENDEDOR, modulos: [Modulos.VENTAS] };

const ana = {
  nombreCompleto: '  Ana   Quispe Mamani ',
  dni: '45678912',
  direccion: 'Av. Ejército 101, Arequipa',
  telefono: '959 111 222',
  cargo: 'Mecánico de Taller',
  sueldo: '1500.50',
  rol: 'MECANICO',
};

let bd: BaseFalsa;
let registrar: RegistrarEmpleado;

beforeEach(() => {
  bd = new BaseFalsa();
  registrar = new RegistrarEmpleado(new UnidadDeTrabajoFalsa(bd));
});

describe('ILA-0027 Registrar empleado', () => {
  it('registra al empleado con su sueldo vigente, audita y responde MSG-89', async () => {
    const r = await registrar.ejecutar(ana, gerente);
    expect(r).toMatchObject({
      codigo: 'MSG-89',
      mensaje: 'El empleado ha sido registrado exitosamente en el sistema.',
      codigoEmpleado: 'EMP-0001',
    });
    expect(bd.empleados[0]).toMatchObject({ nombreCompleto: 'Ana Quispe Mamani', telefono: '959111222', rol: 'MECANICO' });
    expect(bd.sueldos).toEqual([{ empleadoId: 1, monto: 1500.5, vigente: true }]);
    expect(bd.auditoria[0]).toMatchObject({ accion: 'REGISTRAR_EMPLEADO', entidad: 'Tab_empleado', entidadId: 1 });
  });

  it.each([
    ['nombreCompleto', 'Nombre Completo'],
    ['dni', 'DNI'],
    ['direccion', 'Dirección'],
    ['telefono', 'Teléfono'],
    ['cargo', 'Cargo'],
    ['sueldo', 'Sueldo'],
    ['rol', 'Rol'],
  ])('MSG-85 si falta %s', async (campo, etiqueta) => {
    await expect(registrar.ejecutar({ ...ana, [campo]: ' ' }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-85',
      campo,
      message: `El campo ${etiqueta} es obligatorio. Por favor, complételo para continuar.`,
    });
    expect(bd.empleados).toHaveLength(0);
  });

  it.each(['4567891', '456789123', '4567891A'])('MSG-86 con DNI %s', async (dni) => {
    await expect(registrar.ejecutar({ ...ana, dni }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-86',
      message: 'El DNI ingresado no tiene un formato válido. Por favor, verifique el dato e intente nuevamente.',
    });
  });

  it.each(['0', '-100', 'abc', '1500.555'])('MSG-87 con sueldo %s', async (sueldo) => {
    await expect(registrar.ejecutar({ ...ana, sueldo }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-87',
      message:
        'El sueldo ingresado debe ser un valor numérico positivo mayor que cero. Por favor, corrija el dato para continuar.',
    });
  });

  it('MSG-88 con un DNI ya registrado, sin insertar nada', async () => {
    await registrar.ejecutar(ana, gerente);
    await expect(registrar.ejecutar({ ...ana, nombreCompleto: 'Otra Persona' }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-88',
      campo: 'dni',
    });
    expect(bd.empleados).toHaveLength(1);
    expect(bd.sueldos).toHaveLength(1);
  });

  it('rechaza un rol fuera del catálogo', async () => {
    await expect(registrar.ejecutar({ ...ana, rol: 'CAJERO' }, gerente)).rejects.toMatchObject({ campo: 'rol' });
  });

  it('si falla el registro del sueldo no queda el empleado (rollback)', async () => {
    bd.fallarSueldo = true;
    await expect(registrar.ejecutar(ana, gerente)).rejects.toThrow('fallo técnico');
    expect(bd.empleados).toHaveLength(0);
    expect(bd.auditoria).toHaveLength(0);
  });

  it('exige el permiso del módulo MOD-07', async () => {
    await expect(registrar.ejecutar(ana, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    await expect(registrar.ejecutar(ana, undefined)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});
