import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type { DatosGasto, GastoOperativo } from '../../dominio/finanzas/GastoOperativo';
import type { ConsultaGastos, RepositorioGastos } from '../../dominio/finanzas/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { ActualizarGasto } from './ActualizarGasto';
import { ConsultarGastos } from './ConsultarGastos';
import { EliminarGasto } from './EliminarGasto';
import { RegistrarGasto } from './RegistrarGasto';

type Guardado = GastoOperativo & { usuarioId: number };

class BaseFalsa {
  gastos: Guardado[] = [];
  auditoria: EntradaAuditoria[] = [];
}

// Confirma los cambios solo si el caso de uso termina sin error (COMMIT/ROLLBACK).
class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { gastos: this.bd.gastos.map((g) => ({ ...g })), auditoria: [...this.bd.auditoria] };
    const gastos: RepositorioGastos = {
      existeCategoria: async (id) => id === 1 || id === 2,
      registrar: async (d: DatosGasto, usuarioId) => {
        const id = tx.gastos.length + 1;
        tx.gastos.push({ ...d, id, usuarioId, version: 1 });
        return id;
      },
      bloquear: async (id) => {
        const g = tx.gastos.find((x) => x.id === id);
        return g ? { ...g } : null;
      },
      actualizar: async (id, d) => {
        const g = tx.gastos.find((x) => x.id === id)!;
        Object.assign(g, d, { version: g.version + 1 });
        return g.version;
      },
      eliminar: async (id) => void (tx.gastos = tx.gastos.filter((g) => g.id !== id)),
    };
    const resultado = await trabajo({
      gastos,
      ingresos: {
        area: async (id: number) => (id === 1 ? { id, nombre: 'Servicio de Taller', habilitada: false } : null),
      },
      auditoria: { registrar: async (e) => void tx.auditoria.push(e) },
    } as unknown as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const usuario = (rol: Rol, modulos: UsuarioAutenticado['modulos']): UsuarioAutenticado => ({
  id: 7,
  usuario: rol.toLowerCase(),
  nombreCompleto: rol,
  rol,
  modulos,
});
const gerente = usuario(Rol.GERENTE, [Modulos.FINANCIERO]);
const vendedor = usuario(Rol.VENDEDOR, [Modulos.VENTAS]);

// «Hoy» fijo para validar fechas futuras.
const hoy = () => '2026-11-29';
const datos = { concepto: 'Waipes', monto: '12.50', fecha: '2026-11-29', categoriaId: 1 };
const guardado = { concepto: 'Waipes', monto: 12.5, fecha: '2026-11-29', categoriaId: 1 };

let bd: BaseFalsa;
let uow: UnidadDeTrabajoFalsa;

beforeEach(() => {
  bd = new BaseFalsa();
  uow = new UnidadDeTrabajoFalsa(bd);
});

const registrar = (entrada: Record<string, unknown> = datos, u = gerente) =>
  new RegistrarGasto(uow, hoy).ejecutar(entrada, u);

const obligatorio = (campo: string) => `El campo ${campo} es obligatorio. Por favor, complételo para continuar.`;
const montoInvalido = 'El monto ingresado no es válido. Debe ser un valor numérico mayor a cero.';
const fechaInvalida = 'La fecha ingresada no es válida. Verifique el formato o que no corresponda a una fecha futura.';

describe('ILA-0039 Registrar gasto operativo', () => {
  it('registra sin comprobante, con el usuario y auditoría (LBL-01)', async () => {
    const r = await registrar();
    expect(r).toMatchObject({ codigo: 'LBL-01', mensaje: 'El gasto operativo ha sido registrado exitosamente.' });
    expect(bd.gastos[0]).toMatchObject({ ...guardado, usuarioId: 7 });
    expect(bd.auditoria[0]).toMatchObject({ accion: 'REGISTRAR_GASTO', usuarioId: 7 });
  });

  it.each([
    [{ ...datos, concepto: ' ' }, 'MSG-35', obligatorio('Concepto')],
    [{ ...datos, monto: '' }, 'MSG-35', obligatorio('Monto')],
    [{ ...datos, fecha: '' }, 'MSG-35', obligatorio('Fecha')],
    [{ ...datos, categoriaId: '' }, 'MSG-35', obligatorio('Categoría')],
    [{ ...datos, monto: '0' }, 'MSG-36', montoInvalido],
    [{ ...datos, monto: '-3' }, 'MSG-36', montoInvalido],
    [{ ...datos, monto: 'abc' }, 'MSG-36', montoInvalido],
    [{ ...datos, monto: '0.001' }, 'MSG-36', montoInvalido],
    [{ ...datos, monto: '1e12' }, 'MSG-36', montoInvalido],
    [{ ...datos, fecha: '2026-11-30' }, 'MSG-37', fechaInvalida],
    [{ ...datos, fecha: '2026-02-30' }, 'MSG-37', fechaInvalida],
    [{ ...datos, fecha: '29/11/2026' }, 'MSG-37', fechaInvalida],
    [{ ...datos, categoriaId: 99 }, 'VAL-GASTO', 'La categoría seleccionada no existe.'],
  ])('rechaza datos inválidos sin cambios (%#)', async (entrada, codigo, message) => {
    await expect(registrar(entrada)).rejects.toMatchObject({ codigo, message });
    expect(bd.gastos).toHaveLength(0);
    expect(bd.auditoria).toHaveLength(0);
  });

  it('niega el registro sin el módulo MOD-09', async () => {
    await expect(registrar(datos, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    expect(bd.gastos).toHaveLength(0);
  });
});

describe('ILA-0040 Consultar gastos operativos', () => {
  const filtros: unknown[] = [];
  const consulta: ConsultaGastos = {
    listar: async (f) => {
      filtros.push(f);
      return [];
    },
    detalle: async () => null,
    categorias: async () => [],
  };
  const caso = new ConsultarGastos(consulta);

  it('normaliza los filtros de SEL-13 y SEL-14', async () => {
    await caso.listar(gerente, { categoriaId: '2', desde: '2026-11-01', hasta: '2026-11-30' });
    await caso.listar(gerente, { categoriaId: 'x', desde: 'ayer', hasta: '' });
    expect(filtros).toEqual([
      { categoriaId: 2, desde: '2026-11-01', hasta: '2026-11-30' },
      { categoriaId: undefined, desde: undefined, hasta: undefined },
    ]);
  });

  it('rechaza un período invertido (MSG-113)', async () => {
    await expect(caso.listar(gerente, { desde: '2026-11-02', hasta: '2026-11-01' })).rejects.toMatchObject({
      codigo: 'MSG-113',
      message: 'El periodo seleccionado no es válido. La fecha inicial no puede ser posterior a la fecha final.',
    });
  });

  it('niega la consulta sin permiso', async () => {
    await expect(caso.listar(vendedor, {})).rejects.toBeInstanceOf(ErrorAutorizacion);
    await expect(caso.categorias(vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});

describe('ILA-0041 Actualizar gasto operativo', () => {
  const actualizar = (id: number, entrada: Record<string, unknown>, u = gerente) =>
    new ActualizarGasto(uow, hoy).ejecutar(id, entrada, u);

  beforeEach(async () => {
    await registrar();
  });

  it('actualiza y audita el valor anterior y el nuevo (MSG-116)', async () => {
    const r = await actualizar(1, { ...datos, monto: '20', version: 1 });
    expect(r).toMatchObject({ codigo: 'MSG-116', mensaje: 'El gasto operativo ha sido actualizado exitosamente.', version: 2 });
    expect(bd.gastos[0].monto).toBe(20);
    expect(bd.auditoria.at(-1)).toMatchObject({
      accion: 'ACTUALIZAR_GASTO',
      detalle: { anterior: { monto: 12.5 }, nuevo: { monto: 20 } },
    });
  });

  it.each([
    [{ ...datos, concepto: '', version: 1 }, 'MSG-35'],
    [{ ...datos, monto: '0', version: 1 }, 'MSG-36'],
    [{ ...datos, fecha: '2027-01-01', version: 1 }, 'MSG-37'],
    [{ ...datos, version: 9 }, 'GASTO-MODIFICADO'],
    [{ ...datos }, 'VAL-VERSION'],
  ])('rechaza sin cambios (%#)', async (entrada, codigo) => {
    await expect(actualizar(1, entrada)).rejects.toMatchObject({ codigo });
    expect(bd.gastos[0]).toMatchObject({ ...guardado, version: 1 });
    expect(bd.auditoria).toHaveLength(1);
  });

  it('informa un gasto que ya no existe (MSG-115) y niega sin permiso', async () => {
    await expect(actualizar(9, { ...datos, version: 1 })).rejects.toMatchObject({
      codigo: 'MSG-115',
      message: 'El registro que intenta actualizar ya no existe. Puede haber sido eliminado previamente.',
    });
    await expect(actualizar(1, { ...datos, version: 1 }, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});

describe('ILA-0042 Eliminar gasto operativo', () => {
  const eliminar = (id: number, u = gerente) => new EliminarGasto(uow).ejecutar(id, u);

  beforeEach(async () => {
    await registrar();
  });

  it('elimina con auditoría (MSG-119)', async () => {
    const r = await eliminar(1);
    expect(r).toMatchObject({ codigo: 'MSG-119', mensaje: 'El gasto operativo ha sido eliminado exitosamente.' });
    expect(bd.gastos).toHaveLength(0);
    expect(bd.auditoria.at(-1)).toMatchObject({ accion: 'ELIMINAR_GASTO', detalle: { monto: 12.5 } });
  });

  it('informa un gasto que ya no existe (MSG-118) y niega sin permiso', async () => {
    await expect(eliminar(9)).rejects.toMatchObject({
      codigo: 'MSG-118',
      message: 'El registro ya no existe o fue eliminado previamente.',
    });
    await expect(eliminar(1, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    expect(bd.gastos).toHaveLength(1);
    expect(bd.auditoria).toHaveLength(1);
  });
});

describe('S12 Área opcional del gasto', () => {
  it('sin área queda en null', async () => {
    await registrar();
    expect(bd.gastos[0].areaId).toBeNull();
  });

  it('guarda el área elegida, aunque no admita ingresos, y la actualiza', async () => {
    await registrar({ ...datos, areaId: '1' });
    expect(bd.gastos[0].areaId).toBe(1);
    await new ActualizarGasto(uow, hoy).ejecutar(1, { ...datos, areaId: '', version: 1 }, gerente);
    expect(bd.gastos[0].areaId).toBeNull();
  });

  it.each(['99', 'abc'])('rechaza el área %s sin cambios', async (areaId) => {
    await expect(registrar({ ...datos, areaId })).rejects.toMatchObject({
      codigo: 'VAL-GASTO',
      message: 'El área seleccionada no existe.',
    });
    expect(bd.gastos).toHaveLength(0);
    expect(bd.auditoria).toHaveLength(0);
  });
});
