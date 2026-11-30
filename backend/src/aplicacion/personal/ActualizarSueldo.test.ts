import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion, ErrorConflicto } from '../../dominio/compartido/errores';
import type { RepositorioSueldos } from '../../dominio/personal/repositorios';
import type { SueldoRegistrado } from '../../dominio/personal/Sueldo';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { ActualizarSueldo } from './ActualizarSueldo';

// Base falsa: el sueldo 10 (empleado 1) existe; cualquier otro id fue eliminado.
class BaseFalsa {
  sueldos: SueldoRegistrado[] = [{ id: 10, empleadoId: 1, monto: 1300, fechaVigencia: '2026-11-01' }];
  auditoria: EntradaAuditoria[] = [];
}

class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { sueldos: this.bd.sueldos.map((s) => ({ ...s })), auditoria: [...this.bd.auditoria] };
    const sueldos: Partial<RepositorioSueldos> = {
      bloquear: async (id) => {
        const s = tx.sueldos.find((x) => x.id === id);
        return s ? { ...s } : null;
      },
      actualizar: async (id, d) => {
        Object.assign(tx.sueldos.find((x) => x.id === id)!, d);
      },
    };
    const resultado = await trabajo({
      sueldos: sueldos as RepositorioSueldos,
      auditoria: { registrar: async (e) => void tx.auditoria.push(e) },
    } as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const gerente: UsuarioAutenticado = { id: 1, usuario: 'gerente', nombreCompleto: 'G', rol: Rol.GERENTE, modulos: [Modulos.PERSONAL] };
const vendedorConModulo: UsuarioAutenticado = { ...gerente, rol: Rol.VENDEDOR };

const entrada = { monto: '1450.75', fechaVigencia: '2026-12-01' };

let bd: BaseFalsa;
let actualizar: ActualizarSueldo;

beforeEach(() => {
  bd = new BaseFalsa();
  actualizar = new ActualizarSueldo(new UnidadDeTrabajoFalsa(bd));
});

describe('ILA-0046 Actualizar sueldo de empleado', () => {
  it('actualiza monto y fecha de vigencia, audita los valores anteriores y responde MSG-116', async () => {
    const r = await actualizar.ejecutar(10, entrada, gerente);
    expect(r).toEqual({ codigo: 'MSG-116', mensaje: 'El sueldo del empleado ha sido actualizado exitosamente.' });
    expect(bd.sueldos[0]).toEqual({ id: 10, empleadoId: 1, monto: 1450.75, fechaVigencia: '2026-12-01' });
    expect(bd.auditoria[0]).toMatchObject({
      accion: 'ACTUALIZAR_SUELDO',
      entidadId: 10,
      detalle: { ilacion: 'ILA-0046', anterior: { monto: 1300, fechaVigencia: '2026-11-01' } },
    });
  });

  it.each([
    [{ fechaVigencia: '2026-12-01' }, 'Monto', 'monto'],
    [{ monto: '  ', fechaVigencia: '2026-12-01' }, 'Monto', 'monto'],
    [{ monto: '1500' }, 'Fecha de vigencia', 'fechaVigencia'],
  ])('MSG-122 si falta un campo obligatorio (%o)', async (datos, etiqueta, campo) => {
    await expect(actualizar.ejecutar(10, datos, gerente)).rejects.toMatchObject({
      codigo: 'MSG-122',
      message: `El campo ${etiqueta} es obligatorio. Por favor, complételo para continuar.`,
      campo,
    });
    expect(bd.sueldos[0].monto).toBe(1300);
  });

  it.each(['0', '-50', 'abc', '12.345'])('MSG-123 con el monto %s', async (monto) => {
    await expect(actualizar.ejecutar(10, { ...entrada, monto }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-123',
      message: 'El monto ingresado no es válido. Debe ser un valor numérico mayor a cero.',
    });
  });

  it('rechaza una fecha de vigencia inexistente', async () => {
    await expect(actualizar.ejecutar(10, { ...entrada, fechaVigencia: '2026-02-30' }, gerente)).rejects.toMatchObject({
      codigo: 'VAL-SUELDO',
    });
  });

  it('MSG-115 si el sueldo ya fue eliminado, sin auditar', async () => {
    const error = await actualizar.ejecutar(99, entrada, gerente).catch((e) => e);
    expect(error).toBeInstanceOf(ErrorConflicto);
    expect(error).toMatchObject({
      codigo: 'MSG-115',
      message: 'El registro de sueldo que intenta actualizar ya no existe. Puede haber sido eliminado previamente.',
    });
    expect(bd.auditoria).toHaveLength(0);
  });

  it('solo el Gerente puede modificar sueldos (RN-PER-07)', async () => {
    await expect(actualizar.ejecutar(10, entrada, vendedorConModulo)).rejects.toBeInstanceOf(ErrorAutorizacion);
    await expect(actualizar.ejecutar(10, entrada, vendedorConModulo)).rejects.toThrow(
      'Acceso denegado. Solo el perfil Gerente puede modificar sueldos de empleados.',
    );
    expect(bd.sueldos[0].monto).toBe(1300);
  });
});
