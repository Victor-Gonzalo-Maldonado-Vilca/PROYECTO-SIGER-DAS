import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type { DatosIngreso, Ingreso } from '../../dominio/finanzas/Ingreso';
import type { ConsultaIngresos, RepositorioIngresos } from '../../dominio/finanzas/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { ConsultarIngresos } from './ConsultarIngresos';
import { EliminarIngreso } from './EliminarIngreso';
import { RegistrarIngreso } from './RegistrarIngreso';

class BaseFalsa {
  ingresos: Ingreso[] = [];
  auditoria: EntradaAuditoria[] = [];
  mecanicos: number[] = [5];
}

const areas = [
  { id: 1, nombre: 'Servicio de Taller', habilitada: true },
  { id: 2, nombre: 'Venta de Repuestos/Accesorios', habilitada: true },
  { id: 3, nombre: 'Área sin habilitar', habilitada: false },
];

// Confirma los cambios solo si el caso de uso termina sin error (COMMIT/ROLLBACK).
class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { ingresos: [...this.bd.ingresos], auditoria: [...this.bd.auditoria] };
    const ingresos: RepositorioIngresos = {
      area: async (id) => areas.find((a) => a.id === id) ?? null,
      esMecanico: async (id) => this.bd.mecanicos.includes(id),
      hayMecanicos: async () => this.bd.mecanicos.length > 0,
      registrar: async (d: DatosIngreso) => {
        const id = tx.ingresos.length + 1;
        const codigo = `ING-${String(id).padStart(4, '0')}`;
        tx.ingresos.push({ ...d, id, codigo });
        return { id, codigo };
      },
      bloquear: async (id) => tx.ingresos.find((i) => i.id === id) ?? null,
      eliminar: async (id) => void (tx.ingresos = tx.ingresos.filter((i) => i.id !== id)),
    };
    const resultado = await trabajo({
      ingresos,
      auditoria: { registrar: async (e) => void tx.auditoria.push(e) },
    } as RepositoriosTransaccionales);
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

const hoy = () => '2026-11-29';
const datos = { areaId: 2, monto: '80', concepto: 'Venta de casco', fecha: '2026-11-20' };

let bd: BaseFalsa;
let uow: UnidadDeTrabajoFalsa;

beforeEach(() => {
  bd = new BaseFalsa();
  uow = new UnidadDeTrabajoFalsa(bd);
});

const registrar = (entrada: Record<string, unknown> = datos, u = gerente) =>
  new RegistrarIngreso(uow, hoy).ejecutar(entrada, u);

describe('ILA-0056 Registrar ingreso', () => {
  it('registra con usuario y auditoría (MSG-133)', async () => {
    const r = await registrar();
    expect(r).toMatchObject({ codigo: 'MSG-133', mensaje: 'El ingreso ha sido registrado exitosamente en el sistema.' });
    expect(bd.ingresos[0]).toMatchObject({ areaId: 2, monto: 80, fecha: '2026-11-20', usuarioId: 7 });
    expect(bd.auditoria[0]).toMatchObject({ accion: 'REGISTRAR_INGRESO', usuarioId: 7 });
  });

  it('usa la fecha actual si INP-64 queda vacío', async () => {
    await registrar({ ...datos, fecha: '' });
    expect(bd.ingresos[0].fecha).toBe('2026-11-29');
  });

  it.each([
    [{ ...datos, areaId: '' }, 'LBL-20', 'Debe seleccionar un área de negocio.'],
    [{ ...datos, areaId: 99 }, 'LBL-20', 'Debe seleccionar un área de negocio.'],
    [{ ...datos, monto: '0' }, 'LBL-20', 'El monto debe ser un valor numérico mayor a cero.'],
    [{ ...datos, monto: 'x' }, 'LBL-20', 'El monto debe ser un valor numérico mayor a cero.'],
    [{ ...datos, concepto: '  ' }, 'LBL-20', 'El concepto del ingreso no puede estar vacío.'],
    [{ ...datos, fecha: '2026-11-30' }, 'LBL-20', 'La fecha de registro no es válida ni puede ser futura.'],
    [{ ...datos, areaId: 3 }, 'AREA-NO-HABILITADA', 'El área «Área sin habilitar» aún no está habilitada para registrar ingresos.'],
    [{ ...datos, areaId: 1 }, 'LBL-20', 'Debe seleccionar un mecánico responsable del servicio.'],
    [{ ...datos, areaId: 1, empleadoId: '9' }, 'LBL-20', 'Debe seleccionar un mecánico responsable del servicio.'],
  ])('rechaza sin cambios (%#)', async (entrada, codigo, message) => {
    await expect(registrar(entrada)).rejects.toMatchObject({ codigo, message });
    expect(bd.ingresos).toHaveLength(0);
    expect(bd.auditoria).toHaveLength(0);
  });

  it('vincula el mecánico en Servicio de Taller (SEL-21) y lo audita', async () => {
    await registrar({ ...datos, areaId: 1, empleadoId: '5' });
    expect(bd.ingresos[0]).toMatchObject({ areaId: 1, empleadoId: 5 });
    expect(bd.auditoria[0]).toMatchObject({ detalle: { empleadoId: 5 } });
  });

  it('ignora el mecánico en otra área', async () => {
    await registrar({ ...datos, empleadoId: '5' });
    expect(bd.ingresos[0].empleadoId).toBeNull();
  });

  it('rechaza el taller sin mecánicos registrados (LBL-20)', async () => {
    bd.mecanicos = [];
    await expect(registrar({ ...datos, areaId: 1 })).rejects.toMatchObject({
      codigo: 'LBL-20',
      message: 'No existen mecánicos activos disponibles para asociar al ingreso.',
    });
    expect(bd.ingresos).toHaveLength(0);
    expect(bd.auditoria).toHaveLength(0);
  });

  it('niega el registro sin el módulo MOD-09', async () => {
    await expect(registrar(datos, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});

describe('ILA-0057 Eliminar ingreso', () => {
  const eliminar = (id: number, motivo: unknown, u = gerente) => new EliminarIngreso(uow).ejecutar(id, { motivo }, u);

  beforeEach(async () => {
    await registrar();
  });

  it('elimina y audita el motivo (MSG-134)', async () => {
    const r = await eliminar(1, 'Duplicado');
    expect(r).toMatchObject({
      codigo: 'MSG-134',
      mensaje: 'El ingreso ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse.',
    });
    expect(bd.ingresos).toHaveLength(0);
    expect(bd.auditoria.at(-1)).toMatchObject({ accion: 'ELIMINAR_INGRESO', motivo: 'Duplicado', detalle: { monto: 80 } });
  });

  it('audita el mecánico del ingreso de taller eliminado', async () => {
    await registrar({ ...datos, areaId: 1, empleadoId: '5' });
    await eliminar(2, 'Duplicado');
    expect(bd.auditoria.at(-1)).toMatchObject({ accion: 'ELIMINAR_INGRESO', detalle: { empleadoId: 5 } });
  });

  it.each([
    [1, '  ', 'Debe ingresar el motivo de la eliminación.'],
    [9, 'x', 'El ingreso seleccionado ya no existe en el sistema.'],
  ])('rechaza sin cambios (%s, LBL-27)', async (id, motivo, message) => {
    await expect(eliminar(id, motivo)).rejects.toMatchObject({ codigo: 'LBL-27', message });
    expect(bd.ingresos).toHaveLength(1);
    expect(bd.auditoria).toHaveLength(1);
  });

  it('niega la baja sin permiso', async () => {
    await expect(eliminar(1, 'x', vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    expect(bd.ingresos).toHaveLength(1);
  });
});

describe('ILA-0059 Consultar totales por área y período', () => {
  const llamadas: unknown[] = [];
  const consulta: ConsultaIngresos = {
    listar: async () => [],
    areas: async () => [],
    mecanicos: async () => [{ id: 5, nombre: 'Mecánico' }],
    porMecanico: async (f) => {
      llamadas.push(f);
      return [
        { empleadoId: 5, mecanico: 'A', servicios: 2, total: 0.1 },
        { empleadoId: 6, mecanico: 'B', servicios: 1, total: 0.2 },
      ];
    },
    totales: async (f) => {
      llamadas.push(f);
      return [
        { areaId: 2, area: 'Venta de Repuestos/Accesorios', total: 0.1 },
        { areaId: 3, area: 'Venta de Motos', total: 0.2 },
      ];
    },
  };
  const caso = new ConsultarIngresos(consulta);

  it('devuelve el total por área y el general sin error de redondeo', async () => {
    const r = await caso.totales(gerente, { desde: '2026-11-01', hasta: '2026-11-30', areaId: '' });
    expect(r.total).toBe(0.3);
    expect(r.areas).toHaveLength(2);
    expect(llamadas.at(-1)).toEqual({ desde: '2026-11-01', hasta: '2026-11-30', areaId: undefined });
  });

  it.each([
    [{ desde: '', hasta: '2026-11-30' }, 'Debe completar la fecha de inicio y la fecha de fin.'],
    [{ desde: '2026-11-02', hasta: '2026-11-01' }, 'La fecha de inicio debe ser anterior o igual a la fecha de fin.'],
  ])('valida el rango (LBL-22) %#', async (filtro, message) => {
    await expect(caso.totales(gerente, filtro)).rejects.toMatchObject({ codigo: 'LBL-22', message });
  });

  it('lista los mecánicos de SEL-21 solo con permiso', async () => {
    expect(await caso.mecanicos(gerente)).toEqual([{ id: 5, nombre: 'Mecánico' }]);
    await expect(caso.mecanicos(vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });

  it('niega la consulta sin permiso', async () => {
    await expect(caso.totales(vendedor, {})).rejects.toBeInstanceOf(ErrorAutorizacion);
    await expect(caso.listar(vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});

describe('ILA-0058 Desglose de ingresos por mecánico', () => {
  const filtros: unknown[] = [];
  const caso = new ConsultarIngresos({
    listar: async () => [],
    areas: async () => [],
    mecanicos: async () => [],
    totales: async () => [],
    porMecanico: async (f) => {
      filtros.push(f);
      return [
        { empleadoId: 5, mecanico: 'A', servicios: 2, total: 0.1 },
        { empleadoId: 6, mecanico: 'B', servicios: 1, total: 0.2 },
      ];
    },
  });
  const rango = { desde: '2026-11-01', hasta: '2026-11-30' };

  it('devuelve cada mecánico y el total del área (LBL-25) sin error de redondeo', async () => {
    const r = await caso.porMecanico(gerente, { ...rango, empleadoId: '' });
    expect(r.mecanicos).toHaveLength(2);
    expect(r.total).toBe(0.3);
    expect(filtros.at(-1)).toEqual({ ...rango, empleadoId: undefined });
  });

  it('filtra por un mecánico (SEL-25) e ignora un id fuera de rango', async () => {
    await caso.porMecanico(gerente, { ...rango, empleadoId: '5' });
    expect(filtros.at(-1)).toEqual({ ...rango, empleadoId: 5 });
    await caso.porMecanico(gerente, { ...rango, empleadoId: '99999999999' });
    expect(filtros.at(-1)).toEqual({ ...rango, empleadoId: undefined });
  });

  it.each([
    [{ desde: '', hasta: '2026-11-30' }, 'Debe completar la fecha de inicio y la fecha de fin.'],
    [{ desde: '2026-11-02', hasta: '2026-11-01' }, 'La fecha de inicio debe ser anterior o igual a la fecha de fin.'],
  ])('valida el rango sin consultar (LBL-24) %#', async (filtro, message) => {
    const antes = filtros.length;
    await expect(caso.porMecanico(gerente, filtro)).rejects.toMatchObject({ codigo: 'LBL-24', message });
    expect(filtros).toHaveLength(antes);
  });

  it('niega la consulta sin permiso', async () => {
    await expect(caso.porMecanico(vendedor, rango)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});
