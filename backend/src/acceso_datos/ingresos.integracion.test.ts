import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CalcularUtilidad } from '../aplicacion/finanzas/CalcularUtilidad';
import { ConsultarIngresos } from '../aplicacion/finanzas/ConsultarIngresos';
import { EliminarIngreso } from '../aplicacion/finanzas/EliminarIngreso';
import { RegistrarIngreso } from '../aplicacion/finanzas/RegistrarIngreso';
import { Modulos, Rol, type UsuarioAutenticado } from '../dominio/seguridad/permisos';
import { crearFuenteDatos } from './fuenteDatos';
import { ConsultaIngresosTypeORM } from './repositorios/ingresos';
import { ConsultaUtilidadTypeORM } from './repositorios/utilidad';
import { UnidadDeTrabajoTypeORM } from './UnidadDeTrabajoTypeORM';

// MOD-09 contra PostgreSQL real; solo se borran las filas cuyos ids crea esta corrida.
let ds: DataSource;
let gerente: UsuarioAutenticado;
let uow: UnidadDeTrabajoTypeORM;
const creados: number[] = [];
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
  await ds.query(`DELETE FROM tab_auditoria WHERE entidad = 'Tab_ING' AND entidad_id = ANY($1)`, [creados]);
  await ds.query(`DELETE FROM tab_ingreso WHERE id = ANY($1)`, [creados]);
  await ds.query(`DELETE FROM tab_empleado WHERE id = ANY($1)`, [empleados]);
  await ds.destroy();
});

describe('MOD-09 Ingresos (integración)', () => {
  it('ILA-0056, 0057 y 0059: registra, totaliza por área y elimina', async () => {
    const consultar = new ConsultarIngresos(new ConsultaIngresosTypeORM(ds));
    const area = (await consultar.areas(gerente)).find((a) => a.habilitada && a.nombre !== 'Servicio de Taller')!;
    // Una fecha antigua aísla los totales de los ingresos reales.
    const datos = { areaId: area.id, concepto: 'Prueba de integración', fecha: '2001-03-15' };
    for (const monto of ['0.10', '0.20']) {
      const r = await new RegistrarIngreso(uow).ejecutar({ ...datos, monto }, gerente);
      creados.push(r.ingresoId);
    }

    const periodo = { desde: '2001-03-01', hasta: '2001-03-31' };
    expect(await consultar.totales(gerente, periodo)).toEqual({
      areas: [{ areaId: area.id, area: area.nombre, total: 0.3 }],
      total: 0.3,
    });
    expect(await consultar.listar(gerente, '15/03/2001')).toHaveLength(2);
    // ILA-0043 sobre el mismo período, sin gastos registrados en 2001-03.
    const utilidad = new CalcularUtilidad(new ConsultaUtilidadTypeORM(ds));
    expect(await utilidad.ejecutar(gerente, periodo)).toMatchObject({ ingresos: 0.3, gastos: 0, utilidad: 0.3 });

    const r = await new EliminarIngreso(uow).ejecutar(creados[0], { motivo: 'Prueba' }, gerente);
    expect(r).toMatchObject({ codigo: 'MSG-134' });
    expect(await consultar.totales(gerente, periodo)).toMatchObject({ total: 0.2 });
  });

  it('ILA-0056 taller: vincula al mecánico y ese vínculo impide darlo de baja (ILA-0030)', async () => {
    const consultar = new ConsultarIngresos(new ConsultaIngresosTypeORM(ds));
    const taller = (await consultar.areas(gerente)).find((a) => a.nombre === 'Servicio de Taller')!;
    expect(taller.habilitada).toBe(true);
    const [e] = await ds.query(
      `INSERT INTO tab_empleado (nombre_completo, dni, direccion, telefono, cargo, rol)
       VALUES ('Mecánico de prueba', '99999056', 'Av. Prueba 1', '999999999', 'Mecánico', 'MECANICO') RETURNING id`,
    );
    empleados.push(Number(e.id));
    expect(await consultar.mecanicos(gerente)).toContainEqual({ id: Number(e.id), nombre: 'Mecánico de prueba' });

    const r = await new RegistrarIngreso(uow).ejecutar(
      { areaId: taller.id, empleadoId: e.id, monto: '50', concepto: 'Prueba de taller', fecha: '2001-04-10' },
      gerente,
    );
    creados.push(r.ingresoId);
    const [fila] = await ds.query(`SELECT empleado_id FROM tab_ingreso WHERE id = $1`, [r.ingresoId]);
    expect(Number(fila.empleado_id)).toBe(Number(e.id));
    const segundo = await new RegistrarIngreso(uow).ejecutar(
      { areaId: taller.id, empleadoId: e.id, monto: '25.50', concepto: 'Prueba de taller 2', fecha: '2001-04-11' },
      gerente,
    );
    creados.push(segundo.ingresoId);
    const abril = { desde: '2001-04-01', hasta: '2001-04-30' };
    const fila58 = { empleadoId: Number(e.id), mecanico: 'Mecánico de prueba', servicios: 2, total: 75.5 };
    expect(await consultar.porMecanico(gerente, abril)).toEqual({ mecanicos: [fila58], total: 75.5 });
    expect(await consultar.porMecanico(gerente, { ...abril, empleadoId: String(e.id) })).toMatchObject({ total: 75.5 });
    expect(await consultar.porMecanico(gerente, { desde: '2001-04-12', hasta: '2001-04-30' })).toEqual({ mecanicos: [], total: 0 });

    const referencias = await uow.ejecutar((repos) => repos.personal.referencias(Number(e.id)));
    expect(referencias).toEqual(['2 ingreso(s) de taller']);
  });
});
