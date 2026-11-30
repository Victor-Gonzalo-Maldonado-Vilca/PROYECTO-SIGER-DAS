import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion, ErrorConflicto } from '../../dominio/compartido/errores';
import type { DetalleEmpleado } from '../../dominio/personal/Empleado';
import type { RepositorioPagosSueldo, RepositorioPersonal, RepositorioSueldos } from '../../dominio/personal/repositorios';
import { hoyEnPeru, validarRegistroPago, type DatosRegistroPago } from '../../dominio/personal/Sueldo';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { RegistrarPagoSueldo } from './RegistrarPagoSueldo';

// Base falsa: el empleado 1 tiene el sueldo vigente 10; el 2 no tiene sueldo.
class BaseFalsa {
  empleados = [1, 2];
  vigentes: Record<number, number> = { 1: 10 };
  pagos: Array<DatosRegistroPago & { sueldoId: number; usuarioId: number }> = [];
  auditoria: EntradaAuditoria[] = [];
}

class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { pagos: [...this.bd.pagos], auditoria: [...this.bd.auditoria] };
    const personal: Partial<RepositorioPersonal> = {
      bloquear: async (id) => (this.bd.empleados.includes(id) ? ({ id } as DetalleEmpleado) : null),
    };
    const sueldos: Partial<RepositorioSueldos> = { vigente: async (id) => this.bd.vigentes[id] ?? null };
    const pagosSueldo: RepositorioPagosSueldo = {
      registrar: async (d, sueldoId, usuarioId) => {
        tx.pagos.push({ ...d, sueldoId, usuarioId });
        return tx.pagos.length;
      },
    };
    const resultado = await trabajo({
      personal: personal as RepositorioPersonal,
      sueldos: sueldos as RepositorioSueldos,
      pagosSueldo,
      auditoria: { registrar: async (e) => void tx.auditoria.push(e) },
    } as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const gerente: UsuarioAutenticado = { id: 1, usuario: 'gerente', nombreCompleto: 'G', rol: Rol.GERENTE, modulos: [Modulos.PERSONAL] };
const mecanicoConModulo: UsuarioAutenticado = { ...gerente, id: 3, rol: Rol.MECANICO };

const entrada = { empleadoId: '1', monto: '800', fechaPago: '2026-11-15' };

let bd: BaseFalsa;
let registrar: RegistrarPagoSueldo;

beforeEach(() => {
  bd = new BaseFalsa();
  registrar = new RegistrarPagoSueldo(new UnidadDeTrabajoFalsa(bd));
});

describe('ILA-0048 Registrar pago de sueldo', () => {
  it('registra el pago referenciado al sueldo vigente, audita y responde MSG-132', async () => {
    const r = await registrar.ejecutar(entrada, gerente);
    expect(r).toMatchObject({ codigo: 'MSG-132', mensaje: 'El pago del sueldo ha sido registrado exitosamente.' });
    expect(bd.pagos[0]).toEqual({ empleadoId: 1, monto: 800, fechaPago: '2026-11-15', sueldoId: 10, usuarioId: 1 });
    expect(bd.auditoria[0]).toMatchObject({ accion: 'REGISTRAR_PAGO_SUELDO', entidad: 'Tab_pago_sueldo' });
  });

  it.each([
    ['empleadoId', 'Empleado'],
    ['monto', 'Monto'],
    ['fechaPago', 'Fecha de pago'],
  ])('MSG-129 si falta %s', async (campo, etiqueta) => {
    await expect(registrar.ejecutar({ ...entrada, [campo]: ' ' }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-129',
      campo,
      message: `El campo ${etiqueta} es obligatorio. Por favor, complételo para continuar.`,
    });
  });

  it.each(['0', '-5', 'cien'])('MSG-130 con monto %s', async (monto) => {
    await expect(registrar.ejecutar({ ...entrada, monto }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-130',
      message: 'El monto ingresado no es válido. Debe ser un valor numérico mayor a cero.',
    });
  });

  it('MSG-131 con fecha futura; hoy sí se acepta', () => {
    const mensaje = 'La fecha de pago no es válida. Verifique que no corresponda a una fecha futura.';
    expect(() => validarRegistroPago({ ...entrada, fechaPago: '2026-11-30' }, '2026-11-29')).toThrow(mensaje);
    expect(() => validarRegistroPago({ ...entrada, fechaPago: '2026-13-01' }, '2026-11-29')).toThrow(mensaje);
    expect(validarRegistroPago({ ...entrada, fechaPago: '2026-11-29' }, '2026-11-29').fechaPago).toBe('2026-11-29');
  });

  it('la fecha de hoy se calcula en hora de Perú', () => {
    expect(hoyEnPeru()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('el monto puede ser distinto del sueldo base (RN-PER-12)', async () => {
    await registrar.ejecutar({ ...entrada, monto: '99999.99' }, gerente);
    expect(bd.pagos[0].monto).toBe(99999.99);
  });

  it('no registra si el empleado no tiene sueldo vigente', async () => {
    const intento = registrar.ejecutar({ ...entrada, empleadoId: 2 }, gerente);
    await expect(intento).rejects.toBeInstanceOf(ErrorConflicto);
    await expect(intento).rejects.toMatchObject({ codigo: 'SIN-SUELDO-VIGENTE' });
    expect(bd.pagos).toHaveLength(0);
  });

  it('empleado inexistente', async () => {
    await expect(registrar.ejecutar({ ...entrada, empleadoId: 50 }, gerente)).rejects.toMatchObject({ codigo: 'NO-ENCONTRADO' });
  });

  it('solo el perfil Gerente', async () => {
    await expect(registrar.ejecutar(entrada, mecanicoConModulo)).rejects.toMatchObject({
      message: 'Acceso denegado. Solo el perfil Gerente puede registrar pagos de sueldo.',
    });
    await expect(registrar.ejecutar(entrada, undefined)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});
