import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type { ConsultaReportes, ReporteGuardado } from '../../dominio/finanzas/ReporteFinanciero';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { ConsultarReportes } from './ConsultarReportes';
import { EliminarReporte } from './EliminarReporte';
import { ImprimirReporte } from './ImprimirReporte';

interface Guardado {
  id: number;
  codigo: string;
  areas: number;
  impreso: boolean;
}

let reportes: Guardado[];
let auditoria: EntradaAuditoria[];
let fallarAuditoria: boolean;

// Confirma los cambios solo si el caso de uso termina sin error (COMMIT/ROLLBACK).
const uow: UnidadDeTrabajo = {
  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { reportes: reportes.map((r) => ({ ...r })), auditoria: [...auditoria] };
    const resultado = await trabajo({
      reportes: {
        bloquear: async (id: number) => tx.reportes.find((r) => r.id === id) ?? null,
        marcarExportacion: async (id: number) => void (tx.reportes.find((r) => r.id === id)!.impreso = true),
        eliminar: async (id: number) => void (tx.reportes = tx.reportes.filter((r) => r.id !== id)),
      },
      auditoria: {
        registrar: async (e: EntradaAuditoria) => {
          if (fallarAuditoria) throw new Error('auditoría caída');
          tx.auditoria.push(e);
        },
      },
    } as unknown as RepositoriosTransaccionales);
    ({ reportes, auditoria } = tx);
    return resultado;
  },
};

const usuario = (rol: Rol, modulos: UsuarioAutenticado['modulos']): UsuarioAutenticado => ({
  id: 7,
  usuario: rol.toLowerCase(),
  nombreCompleto: rol,
  rol,
  modulos,
});
const gerente = usuario(Rol.GERENTE, [Modulos.FINANCIERO]);
const vendedor = usuario(Rol.VENDEDOR, [Modulos.VENTAS]);

const noDisponible = {
  codigo: 'MSG-142',
  message: 'El reporte seleccionado no está disponible o su información está incompleta. Intente con otro reporte.',
};
const noEliminable = {
  codigo: 'MSG-146',
  message: 'Debe ingresar un motivo válido y el reporte debe existir en el sistema para poder eliminarlo.',
};

beforeEach(() => {
  reportes = [
    { id: 1, codigo: 'REP-0001', areas: 3, impreso: false },
    { id: 2, codigo: 'REP-0002', areas: 0, impreso: false },
  ];
  auditoria = [];
  fallarAuditoria = false;
});

describe('ILA-0061 Consultar e imprimir reportes', () => {
  const filtros: unknown[] = [];
  const consulta: ConsultaReportes = {
    listar: async (f) => {
      filtros.push(f);
      return [];
    },
    detalle: async () => null,
    rendimiento: async () => [],
  };

  it('normaliza el criterio y las fechas de la búsqueda', async () => {
    await new ConsultarReportes(consulta).listar(gerente, { q: ' rep-0001 ', desde: '2026-11-01', hasta: 'x' });
    expect(filtros.at(-1)).toEqual({ texto: 'rep-0001', desde: '2026-11-01', hasta: undefined });
  });

  it('rechaza un rango invertido sin consultar (MSG-140)', async () => {
    const antes = filtros.length;
    await expect(
      new ConsultarReportes(consulta).listar(gerente, { desde: '2026-11-30', hasta: '2026-11-01' }),
    ).rejects.toMatchObject({
      codigo: 'MSG-140',
      message:
        'El rango de fechas seleccionado no es válido. Verifique que la fecha de inicio sea anterior o igual a la fecha de fin.',
    });
    expect(filtros).toHaveLength(antes);
  });

  it('un reporte inexistente no está disponible', async () => {
    await expect(new ConsultarReportes(consulta).detalle(gerente, 9)).rejects.toMatchObject(noDisponible);
  });

  const guardado = [{ empleadoId: 5, mecanico: 'Guardado', servicios: 1, total: 10 }];
  const actual = [{ empleadoId: 5, mecanico: 'Actual', servicios: 2, total: 30 }];

  it.each([
    ['Todas las áreas', guardado, guardado, false, 0],
    ['Servicio de Taller', [], [], false, 0],
    ['Todas las áreas', null, actual, true, 1],
    ['Venta de Motos', [], null, false, 0],
  ])('TBL-38 de «%s» sale de la copia guardada (%#)', async (area, rendimientoGuardado, esperado, calculado, consultas) => {
    const pedidos: string[][] = [];
    const caso = new ConsultarReportes({
      ...consulta,
      detalle: async () =>
        ({ area, desde: '2026-11-01', hasta: '2026-11-30', rendimientoGuardado }) as unknown as ReporteGuardado,
      rendimiento: async (desde, hasta) => {
        pedidos.push([desde, hasta]);
        return actual;
      },
    });
    const r = await caso.detalle(gerente, 1);
    expect(r.rendimiento).toEqual(esperado);
    expect(r.rendimientoActual).toBe(calculado);
    expect(r).not.toHaveProperty('rendimientoGuardado');
    expect(pedidos).toHaveLength(consultas);
  });

  it('marca la fecha de impresión y la audita (MSG-143)', async () => {
    const r = await new ImprimirReporte(uow).ejecutar(1, gerente);
    expect(r).toEqual({ codigo: 'MSG-143', mensaje: 'La exportación/impresión del reporte se completó correctamente.' });
    expect(reportes[0].impreso).toBe(true);
    expect(auditoria[0]).toMatchObject({ accion: 'IMPRIMIR_REPORTE', entidad: 'Tab_REP', entidadId: 1 });
  });

  it.each([9, 2])('rechaza el reporte %i inexistente o sin detalle, sin cambios', async (id) => {
    await expect(new ImprimirReporte(uow).ejecutar(id, gerente)).rejects.toMatchObject(noDisponible);
    expect(reportes.every((r) => !r.impreso)).toBe(true);
    expect(auditoria).toHaveLength(0);
  });

  it('exige el módulo financiero', async () => {
    await expect(new ImprimirReporte(uow).ejecutar(1, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    await expect(new ConsultarReportes(consulta).listar(vendedor, {})).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});

describe('ILA-0063 Eliminar reporte generado por error', () => {
  const eliminar = (id: number, entrada: Record<string, unknown> = { motivo: 'Rango equivocado' }, u = gerente) =>
    new EliminarReporte(uow).ejecutar(id, entrada, u);

  it('elimina y audita el motivo en la misma transacción (MSG-147)', async () => {
    const r = await eliminar(1);
    expect(r).toEqual({
      codigo: 'MSG-147',
      mensaje: 'El reporte financiero ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse.',
    });
    expect(reportes.map((x) => x.id)).toEqual([2]);
    expect(auditoria[0]).toMatchObject({
      accion: 'ELIMINAR_REPORTE',
      entidad: 'Tab_REP',
      entidadId: 1,
      usuarioId: 7,
      detalle: { codigo: 'REP-0001', motivo: 'Rango equivocado' },
    });
  });

  it.each([
    [1, { motivo: '  ' }],
    [1, {}],
    [9, { motivo: 'Duplicado' }],
  ])('rechaza sin cambios (%#)', async (id, entrada) => {
    await expect(eliminar(id, entrada)).rejects.toMatchObject(noEliminable);
    expect(reportes).toHaveLength(2);
    expect(auditoria).toHaveLength(0);
  });

  it('conserva el reporte si falla la auditoría', async () => {
    fallarAuditoria = true;
    await expect(eliminar(1)).rejects.toThrow('auditoría caída');
    expect(reportes).toHaveLength(2);
  });

  it('exige el módulo financiero', async () => {
    await expect(eliminar(1, { motivo: 'x' }, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    expect(reportes).toHaveLength(2);
  });
});
