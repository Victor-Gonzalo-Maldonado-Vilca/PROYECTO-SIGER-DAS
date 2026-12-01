import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ConsultarReportes } from '../aplicacion/finanzas/ConsultarReportes';
import { EliminarReporte } from '../aplicacion/finanzas/EliminarReporte';
import { ImprimirReporte } from '../aplicacion/finanzas/ImprimirReporte';
import { GenerarReporteFinanciero } from '../aplicacion/finanzas/GenerarReporteFinanciero';
import { RegistrarGasto } from '../aplicacion/finanzas/RegistrarGasto';
import { RegistrarIngreso } from '../aplicacion/finanzas/RegistrarIngreso';
import { Modulos, Rol, type UsuarioAutenticado } from '../dominio/seguridad/permisos';
import { crearFuenteDatos } from './fuenteDatos';
import { ConsultaReportesTypeORM } from './repositorios/reportes';
import { ConsultaUtilidadTypeORM } from './repositorios/utilidad';
import { UnidadDeTrabajoTypeORM } from './UnidadDeTrabajoTypeORM';

// MOD-09 contra PostgreSQL real; solo se borran las filas cuyos ids crea esta corrida.
let ds: DataSource;
let gerente: UsuarioAutenticado;
let uow: UnidadDeTrabajoTypeORM;
const gastos: number[] = [];
const ingresos: number[] = [];
const reportes: number[] = [];
const empleados: number[] = [];

beforeAll(async () => {
  ds = crearFuenteDatos();
  await ds.initialize();
  const [g] = await ds.query(`SELECT id FROM tab_usuario WHERE usuario = 'gerente'`);
  gerente = {
    id: Number(g.id),
    usuario: 'gerente',
    nombreCompleto: 'Gerente',
    rol: Rol.GERENTE,
    modulos: [Modulos.FINANCIERO],
  };
  uow = new UnidadDeTrabajoTypeORM(ds);
});

afterAll(async () => {
  const borrarAuditoria = (entidad: string, ids: number[]) =>
    ds.query(`DELETE FROM tab_auditoria WHERE entidad = $1 AND entidad_id = ANY($2)`, [entidad, ids]);
  await borrarAuditoria('Tab_REP', reportes);
  await borrarAuditoria('Tab_gasto_operativo', gastos);
  await borrarAuditoria('Tab_ING', ingresos);
  await ds.query(`DELETE FROM tab_reporte_detalle WHERE reporte_id = ANY($1)`, [reportes]);
  await ds.query(`DELETE FROM tab_reporte_rendimiento WHERE reporte_id = ANY($1)`, [reportes]);
  await ds.query(`DELETE FROM tab_reporte_financiero WHERE id = ANY($1)`, [reportes]);
  await ds.query(`DELETE FROM tab_gasto_operativo WHERE id = ANY($1)`, [gastos]);
  await ds.query(`DELETE FROM tab_ingreso WHERE id = ANY($1)`, [ingresos]);
  await ds.query(`DELETE FROM tab_pago_sueldo WHERE empleado_id = ANY($1)`, [empleados]);
  await ds.query(`DELETE FROM tab_empleado WHERE id = ANY($1)`, [empleados]);
  await ds.destroy();
});

describe('MOD-09 Reporte financiero (integración)', () => {
  it('ILA-0060: desglosa por área, separa los gastos generales y guarda Tab_REP y Tab_DRA', async () => {
    // Una fecha antigua aísla la prueba de los movimientos reales.
    const fecha = '2001-05-10';
    const [area] = await ds.query(`SELECT id, nombre FROM tab_area_negocio WHERE habilitada AND nombre <> 'Servicio de Taller' ORDER BY id LIMIT 1`);
    const [categoria] = await ds.query(`SELECT id FROM tab_categoria_gasto ORDER BY id LIMIT 1`);
    const gasto = { concepto: 'Prueba de reporte', fecha, categoriaId: categoria.id };

    const ingreso = await new RegistrarIngreso(uow).ejecutar(
      { areaId: area.id, monto: '100.30', concepto: 'Prueba de reporte', fecha },
      gerente,
    );
    ingresos.push(ingreso.ingresoId);
    gastos.push((await new RegistrarGasto(uow).ejecutar({ ...gasto, monto: '0.10', areaId: area.id }, gerente)).gastoId);
    gastos.push((await new RegistrarGasto(uow).ejecutar({ ...gasto, monto: '50' }, gerente)).gastoId);

    const generar = new GenerarReporteFinanciero(uow);
    const rango = { tipoPeriodo: 'MENSUAL', desde: fecha, hasta: fecha };
    const todas = await generar.ejecutar(rango, gerente);
    reportes.push(todas.reporteId);

    expect(todas.codigoReporte).toMatch(/^REP-\d{4,}$/);
    expect(todas.detalle).toHaveLength(4);
    expect(todas.detalle).toContainEqual(
      { areaId: Number(area.id), area: area.nombre, ingresos: 100.3, egresos: 0.1, utilidad: 100.2 },
    );
    expect(todas.detalle[3]).toEqual({ areaId: null, area: 'Gastos generales', ingresos: 0, egresos: 50, utilidad: -50 });
    const [{ filas, utilidad }] = await ds.query(
      `SELECT COUNT(*) AS filas, SUM(utilidad) AS utilidad FROM tab_reporte_detalle WHERE reporte_id = $1`,
      [todas.reporteId],
    );
    expect([Number(filas), Number(utilidad)]).toEqual([4, 50.2]);

    const unArea = await generar.ejecutar({ ...rango, areaId: area.id }, gerente);
    reportes.push(unArea.reporteId);
    expect(unArea.detalle.map((d) => d.areaId)).toEqual([Number(area.id)]);

    const consultar = new ConsultarReportes(new ConsultaReportesTypeORM(ds));
    const encontrados = await consultar.listar(gerente, { q: todas.codigoReporte, desde: fecha, hasta: fecha });
    expect(encontrados).toMatchObject([{ id: todas.reporteId, area: 'Todas las áreas', desde: fecha, hasta: fecha }]);
    expect((await consultar.detalle(gerente, todas.reporteId)).detalle).toEqual(todas.detalle);

    await new ImprimirReporte(uow).ejecutar(todas.reporteId, gerente);
    const [{ fecha_exportacion }] = await ds.query(`SELECT fecha_exportacion FROM tab_reporte_financiero WHERE id = $1`, [
      todas.reporteId,
    ]);
    expect(fecha_exportacion).not.toBeNull();

    await new EliminarReporte(uow).ejecutar(todas.reporteId, { motivo: 'Prueba' }, gerente);
    await expect(consultar.detalle(gerente, todas.reporteId)).rejects.toMatchObject({ codigo: 'MSG-142' });
  });

  it('S20: los sueldos pagados van en la fila «Planilla» y en la utilidad', async () => {
    const fecha = '2001-06-15';
    const [e] = await ds.query(
      `INSERT INTO tab_empleado (nombre_completo, dni, direccion, telefono, cargo, rol)
       VALUES ('Prueba Planilla', $1, 'Calle 1', '999999999', 'Mecánico', 'MECANICO') RETURNING id`,
      [String(Date.now()).slice(-8)],
    );
    empleados.push(e.id);
    await ds.query(
      `INSERT INTO tab_pago_sueldo (empleado_id, monto, fecha_pago, usuario_id) VALUES ($1, 1200.50, $2, $3)`,
      [e.id, fecha, gerente.id],
    );
    const [categoria] = await ds.query(`SELECT id FROM tab_categoria_gasto ORDER BY id LIMIT 1`);
    const gasto = { concepto: 'Prueba de planilla', fecha, categoriaId: categoria.id, monto: '20' };
    gastos.push((await new RegistrarGasto(uow).ejecutar(gasto, gerente)).gastoId);

    const [taller] = await ds.query(`SELECT id FROM tab_area_negocio WHERE nombre = 'Servicio de Taller'`);
    const servicio = await new RegistrarIngreso(uow).ejecutar(
      { areaId: taller.id, empleadoId: e.id, monto: '90', concepto: 'Prueba de rendimiento', fecha: '2001-06-15' },
      gerente,
    );
    ingresos.push(servicio.ingresoId);

    const generar = new GenerarReporteFinanciero(uow);
    const rango = { tipoPeriodo: 'MENSUAL', desde: fecha, hasta: fecha };
    const todas = await generar.ejecutar(rango, gerente);
    reportes.push(todas.reporteId);
    const tbl38 = [{ empleadoId: Number(e.id), mecanico: 'Prueba Planilla', servicios: 1, total: 90 }];
    expect(todas.rendimiento).toEqual(tbl38);
    expect(todas.detalle.slice(-2).map((d) => d.area)).toEqual(['Gastos generales', 'Planilla']);
    expect(todas.detalle.at(-1)).toEqual({ areaId: null, area: 'Planilla', ingresos: 0, egresos: 1200.5, utilidad: -1200.5 });
    const consultar = new ConsultarReportes(new ConsultaReportesTypeORM(ds));
    // Un ingreso posterior no altera el reporte ya generado.
    const posterior = await new RegistrarIngreso(uow).ejecutar(
      { areaId: taller.id, empleadoId: e.id, monto: '10', concepto: 'Posterior al reporte', fecha: '2001-06-15' },
      gerente,
    );
    ingresos.push(posterior.ingresoId);
    expect(await consultar.detalle(gerente, todas.reporteId)).toMatchObject({
      detalle: todas.detalle,
      rendimiento: tbl38,
      rendimientoActual: false,
    });
    // Un reporte anterior al script 070 no tiene copia: se calcula y se avisa.
    await ds.query(`UPDATE tab_reporte_financiero SET rendimiento_guardado = FALSE WHERE id = $1`, [todas.reporteId]);
    expect(await consultar.detalle(gerente, todas.reporteId)).toMatchObject({
      rendimiento: [{ ...tbl38[0], servicios: 2, total: 100 }],
      rendimientoActual: true,
    });
    await new EliminarReporte(uow).ejecutar(todas.reporteId, { motivo: 'Prueba' }, gerente);
    const quedan = await ds.query(`SELECT 1 FROM tab_reporte_rendimiento WHERE reporte_id = $1`, [todas.reporteId]);
    expect(quedan).toHaveLength(0);

    const [area] = await ds.query(`SELECT id FROM tab_area_negocio WHERE nombre = 'Venta de Motos'`);
    const unArea = await generar.ejecutar({ ...rango, areaId: area.id }, gerente);
    reportes.push(unArea.reporteId);
    expect(unArea.detalle.map((d) => d.area)).not.toContain('Planilla');

    expect(await new ConsultaUtilidadTypeORM(ds).totales(fecha, fecha)).toEqual({
      ingresos: 100,
      gastos: 20,
      sueldos: 1200.5,
    });
  });
});
