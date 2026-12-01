import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type { ConsultaReportes, ReporteGuardado } from '../../dominio/finanzas/ReporteFinanciero';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { ConsultarReportes } from './ConsultarReportes';
import { ExportarReporte } from './ExportarReporte';

let exportados: number[];
let auditoria: EntradaAuditoria[];
let generados: unknown[];
let fallarPdf: boolean;

const reporte = {
  id: 1,
  codigo: 'REP-0001',
  area: 'Todas las áreas',
  desde: '2026-11-01',
  hasta: '2026-11-30',
  detalle: [{ areaId: 1, area: 'Servicio de Taller', ingresos: 10, egresos: 0, utilidad: 10 }],
  rendimientoGuardado: [],
} as unknown as ReporteGuardado;

const consulta: ConsultaReportes = {
  listar: async () => [],
  detalle: async (id) => (id === 1 ? reporte : id === 2 ? { ...reporte, id: 2, detalle: [] } : null),
  rendimiento: async () => [],
};

// Confirma los cambios solo si el caso de uso termina sin error (COMMIT/ROLLBACK).
const uow: UnidadDeTrabajo = {
  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { exportados: [...exportados], auditoria: [...auditoria] };
    const resultado = await trabajo({
      reportes: {
        bloquear: async (id: number) => (id === 1 ? { id, codigo: 'REP-0001', areas: 1 } : null),
        marcarExportacion: async (id: number) => void tx.exportados.push(id),
      },
      auditoria: { registrar: async (e: EntradaAuditoria) => void tx.auditoria.push(e) },
    } as unknown as RepositoriosTransaccionales);
    ({ exportados, auditoria } = tx);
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

const exportar = (id: number, u = gerente) =>
  new ExportarReporte(uow, new ConsultarReportes(consulta), {
    generar: (r) => {
      if (fallarPdf) throw new Error('pdf caído');
      generados.push(r);
      return Buffer.from('%PDF-prueba');
    },
  }).ejecutar(id, u);

beforeEach(() => {
  exportados = [];
  auditoria = [];
  generados = [];
  fallarPdf = false;
});

describe('ILA-0061 Exportar reporte a PDF (BTN-70)', () => {
  it('entrega el PDF, marca la exportación y la audita (MSG-143)', async () => {
    expect(await exportar(1)).toEqual({
      codigo: 'MSG-143',
      mensaje: 'La exportación/impresión del reporte se completó correctamente.',
      nombreArchivo: 'REP-0001.pdf',
      contenido: Buffer.from('%PDF-prueba').toString('base64'),
    });
    expect(generados[0]).toMatchObject({ codigo: 'REP-0001', rendimiento: [] });
    expect(exportados).toEqual([1]);
    expect(auditoria[0]).toMatchObject({ accion: 'EXPORTAR_REPORTE', entidad: 'Tab_REP', entidadId: 1 });
  });

  it.each([9, 2])('rechaza el reporte %i inexistente o sin detalle (MSG-142), sin cambios', async (id) => {
    await expect(exportar(id)).rejects.toMatchObject({ codigo: 'MSG-142' });
    expect(generados).toHaveLength(0);
    expect(exportados).toHaveLength(0);
    expect(auditoria).toHaveLength(0);
  });

  it('no marca la exportación si el PDF no se genera', async () => {
    fallarPdf = true;
    await expect(exportar(1)).rejects.toThrow('pdf caído');
    expect(exportados).toHaveLength(0);
  });

  it('exige el módulo financiero', async () => {
    await expect(exportar(1, usuario(Rol.VENDEDOR, [Modulos.VENTAS]))).rejects.toBeInstanceOf(ErrorAutorizacion);
    expect(exportados).toHaveLength(0);
  });
});
