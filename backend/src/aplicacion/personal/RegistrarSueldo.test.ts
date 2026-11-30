import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion, ErrorConflicto } from '../../dominio/compartido/errores';
import type { DetalleEmpleado } from '../../dominio/personal/Empleado';
import type { RepositorioPersonal, RepositorioSueldos } from '../../dominio/personal/repositorios';
import type { DatosRegistroSueldo } from '../../dominio/personal/Sueldo';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { RegistrarSueldo } from './RegistrarSueldo';

// Base falsa: el empleado 1 no tiene sueldo vigente y el 2 sí.
class BaseFalsa {
  empleados = [1, 2];
  sueldos: DatosRegistroSueldo[] = [{ empleadoId: 2, monto: 1300, fechaVigencia: '2026-11-01' }];
  auditoria: EntradaAuditoria[] = [];
}

class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { sueldos: [...this.bd.sueldos], auditoria: [...this.bd.auditoria] };
    const personal: Partial<RepositorioPersonal> = {
      bloquear: async (id) => (this.bd.empleados.includes(id) ? ({ id } as DetalleEmpleado) : null),
    };
    const sueldos: Partial<RepositorioSueldos> = {
      tieneSueldoVigente: async (id) => tx.sueldos.some((s) => s.empleadoId === id),
      registrar: async (d) => {
        tx.sueldos.push(d);
        return tx.sueldos.length;
      },
    };
    const resultado = await trabajo({
      personal: personal as RepositorioPersonal,
      sueldos: sueldos as RepositorioSueldos,
      auditoria: { registrar: async (e) => void tx.auditoria.push(e) },
    } as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const gerente: UsuarioAutenticado = { id: 1, usuario: 'gerente', nombreCompleto: 'G', rol: Rol.GERENTE, modulos: [Modulos.PERSONAL] };
// Un perfil que tuviera MOD-07 sin ser Gerente igual queda fuera (RN-PER-07).
const vendedorConModulo: UsuarioAutenticado = { ...gerente, rol: Rol.VENDEDOR };

const entrada = { empleadoId: '1', monto: '1650.50', fechaVigencia: '2026-12-01' };

let bd: BaseFalsa;
let registrar: RegistrarSueldo;

beforeEach(() => {
  bd = new BaseFalsa();
  registrar = new RegistrarSueldo(new UnidadDeTrabajoFalsa(bd));
});

describe('ILA-0044 Registrar sueldo base', () => {
  it('registra el sueldo vigente, audita y responde MSG-125', async () => {
    const r = await registrar.ejecutar(entrada, gerente);
    expect(r).toMatchObject({ codigo: 'MSG-125', mensaje: 'El sueldo base del empleado ha sido registrado exitosamente.' });
    expect(bd.sueldos.at(-1)).toEqual({ empleadoId: 1, monto: 1650.5, fechaVigencia: '2026-12-01' });
    expect(bd.auditoria[0]).toMatchObject({ accion: 'REGISTRAR_SUELDO', entidad: 'Tab_sueldo_empleado' });
  });

  it.each([
    ['empleadoId', 'Empleado'],
    ['monto', 'Monto'],
    ['fechaVigencia', 'Fecha de vigencia'],
  ])('MSG-122 si falta %s', async (campo, etiqueta) => {
    await expect(registrar.ejecutar({ ...entrada, [campo]: '' }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-122',
      campo,
      message: `El campo ${etiqueta} es obligatorio. Por favor, complételo para continuar.`,
    });
  });

  it.each(['0', '-10', 'abc', '10.999'])('MSG-123 con monto %s', async (monto) => {
    await expect(registrar.ejecutar({ ...entrada, monto }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-123',
      message: 'El monto ingresado no es válido. Debe ser un valor numérico mayor a cero.',
    });
  });

  it.each(['2026-02-30', '01/12/2026'])('rechaza la fecha %s', async (fechaVigencia) => {
    await expect(registrar.ejecutar({ ...entrada, fechaVigencia }, gerente)).rejects.toMatchObject({ campo: 'fechaVigencia' });
  });

  it('MSG-124 si el empleado ya tiene sueldo vigente, sin insertar', async () => {
    const intento = registrar.ejecutar({ ...entrada, empleadoId: 2 }, gerente);
    await expect(intento).rejects.toBeInstanceOf(ErrorConflicto);
    await expect(intento).rejects.toMatchObject({
      codigo: 'MSG-124',
      message: 'El empleado seleccionado ya cuenta con un sueldo base vigente. Utilice la opción Actualizar para modificarlo.',
    });
    expect(bd.sueldos).toHaveLength(1);
  });

  it('empleado inexistente', async () => {
    await expect(registrar.ejecutar({ ...entrada, empleadoId: 99 }, gerente)).rejects.toMatchObject({ codigo: 'NO-ENCONTRADO' });
  });

  it('solo el perfil Gerente', async () => {
    await expect(registrar.ejecutar(entrada, vendedorConModulo)).rejects.toMatchObject({
      message: 'Acceso denegado. Solo el perfil Gerente puede registrar sueldos base.',
    });
    await expect(registrar.ejecutar(entrada, undefined)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});
