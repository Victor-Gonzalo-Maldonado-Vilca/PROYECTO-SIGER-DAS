import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type { DetalleReporte } from '../../dominio/finanzas/ReporteFinanciero';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { GenerarReporteFinanciero } from './GenerarReporteFinanciero';

const montos: DetalleReporte[] = [
  { areaId: 1, area: 'Servicio de Taller', ingresos: 0, egresos: 0 },
  { areaId: 2, area: 'Venta de Repuestos/Accesorios', ingresos: 100.3, egresos: 0.1 },
  { areaId: null, area: 'Gastos generales', ingresos: 0, egresos: 50 },
];

const rendimiento = [{ empleadoId: 5, mecanico: 'A', servicios: 2, total: 80 }];
const areas: Record<number, string> = { 1: 'Servicio de Taller', 2: 'Repuestos' };

let reportes: unknown[];
let auditoria: EntradaAuditoria[];
let pedido: unknown[];
let fallarAuditoria: boolean;

// Confirma los cambios solo si el caso de uso termina sin error (COMMIT/ROLLBACK).
const uow: UnidadDeTrabajo = {
  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { reportes: [...reportes], auditoria: [...auditoria] };
    const resultado = await trabajo({
      ingresos: { area: async (id: number) => (areas[id] ? { id, nombre: areas[id], habilitada: true } : null) },
      reportes: {
        desglosar: async (...args: unknown[]) => {
          pedido = args;
          return montos;
        },
        rendimiento: async () => rendimiento,
        registrar: async (datos: object, usuarioId: number, detalle: object[], guardado: object[]) => {
          tx.reportes.push({ ...datos, usuarioId, detalle, rendimiento: guardado });
          return { id: 1, codigo: 'REP-0001' };
        },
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
const datos = { tipoPeriodo: 'MENSUAL', desde: '2026-11-01', hasta: '2026-11-30', areaId: '' };

const generar = (entrada: Record<string, unknown> = datos, u = gerente) =>
  new GenerarReporteFinanciero(uow).ejecutar(entrada, u);

beforeEach(() => {
  reportes = [];
  auditoria = [];
  pedido = [];
  fallarAuditoria = false;
});

describe('ILA-0060 Generar reporte financiero', () => {
  it('guarda encabezado y desglose con la utilidad por área (MSG-141)', async () => {
    const r = await generar();
    const detalle = [
      { ...montos[0], utilidad: 0 },
      { ...montos[1], utilidad: 100.2 },
      { ...montos[2], utilidad: -50 },
    ];
    expect(r).toEqual({
      codigo: 'MSG-141',
      mensaje: 'El reporte financiero ha sido generado exitosamente con el código REP-0001.',
      reporteId: 1,
      codigoReporte: 'REP-0001',
      detalle,
      rendimiento,
    });
    expect(pedido).toEqual(['2026-11-01', '2026-11-30', null]);
    expect(reportes[0]).toMatchObject({ tipoPeriodo: 'MENSUAL', areaId: null, usuarioId: 7, detalle, rendimiento });
    expect(auditoria[0]).toMatchObject({ accion: 'GENERAR_REPORTE', entidad: 'Tab_REP', entidadId: 1 });
  });

  it('no guarda rendimiento cuando el área no lo muestra', async () => {
    await generar({ ...datos, areaId: '2' });
    expect(reportes[0]).toMatchObject({ rendimiento: [] });
  });

  it('filtra por el área elegida', async () => {
    await generar({ ...datos, areaId: '2' });
    expect(pedido).toEqual(['2026-11-01', '2026-11-30', 2]);
  });

  it.each([
    ['1', rendimiento],
    ['2', null],
  ])('TBL-38 solo acompaña a «Todas las áreas» y al taller (área %s)', async (areaId, esperado) => {
    expect((await generar({ ...datos, areaId })).rendimiento).toEqual(esperado);
  });

  it.each([
    { ...datos, desde: '' },
    { ...datos, hasta: '' },
    { ...datos, desde: '2026-12-01' },
    { ...datos, desde: '2026-02-30' },
  ])('rechaza el rango inválido sin cambios (%#)', async (entrada) => {
    await expect(generar(entrada)).rejects.toMatchObject({
      codigo: 'MSG-140',
      message:
        'El rango de fechas seleccionado no es válido. Verifique que la fecha de inicio sea anterior o igual a la fecha de fin.',
    });
    expect(reportes).toHaveLength(0);
    expect(auditoria).toHaveLength(0);
  });

  it.each([
    { ...datos, tipoPeriodo: 'ANUAL' },
    { ...datos, areaId: '99' },
    { ...datos, areaId: 'abc' },
  ])('rechaza tipo de período o área desconocidos (%#)', async (entrada) => {
    await expect(generar(entrada)).rejects.toMatchObject({ codigo: 'VAL-REPORTE' });
    expect(reportes).toHaveLength(0);
  });

  it('no deja el reporte si falla la auditoría', async () => {
    fallarAuditoria = true;
    await expect(generar()).rejects.toThrow('auditoría caída');
    expect(reportes).toHaveLength(0);
  });

  it('exige el módulo financiero', async () => {
    await expect(generar(datos, usuario(Rol.VENDEDOR, [Modulos.VENTAS]))).rejects.toBeInstanceOf(ErrorAutorizacion);
    expect(reportes).toHaveLength(0);
  });
});
