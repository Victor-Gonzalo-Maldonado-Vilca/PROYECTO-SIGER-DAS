import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ActualizarGasto } from '../aplicacion/finanzas/ActualizarGasto';
import { ConsultarGastos } from '../aplicacion/finanzas/ConsultarGastos';
import { EliminarGasto } from '../aplicacion/finanzas/EliminarGasto';
import { RegistrarGasto } from '../aplicacion/finanzas/RegistrarGasto';
import { Modulos, Rol, type UsuarioAutenticado } from '../dominio/seguridad/permisos';
import { crearFuenteDatos } from './fuenteDatos';
import { ConsultaGastosTypeORM } from './repositorios/gastos';
import { UnidadDeTrabajoTypeORM } from './UnidadDeTrabajoTypeORM';

// MOD-09 contra PostgreSQL real; solo se borran las filas cuyos ids crea esta corrida.
let ds: DataSource;
let gerente: UsuarioAutenticado;
let uow: UnidadDeTrabajoTypeORM;
const creados: number[] = [];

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
  await ds.query(`DELETE FROM tab_auditoria WHERE entidad = 'Tab_gasto_operativo' AND entidad_id = ANY($1)`, [creados]);
  await ds.query(`DELETE FROM tab_gasto_operativo WHERE id = ANY($1)`, [creados]);
  await ds.destroy();
});

describe('MOD-09 Gastos operativos (integración)', () => {
  it('ILA-0039 a ILA-0042: registra, filtra, actualiza y elimina', async () => {
    const consultar = new ConsultarGastos(new ConsultaGastosTypeORM(ds));
    const [categoria] = await consultar.categorias(gerente);
    // Una fecha antigua aísla la prueba de los gastos reales.
    const datos = { concepto: 'Prueba de integración', monto: '12.50', fecha: '2001-03-15', categoriaId: categoria.id };
    const { gastoId } = await new RegistrarGasto(uow).ejecutar(datos, gerente);
    creados.push(gastoId);

    const periodo = { desde: '2001-03-15', hasta: '2001-03-15', categoriaId: categoria.id };
    expect(await consultar.listar(gerente, periodo)).toContainEqual(
      expect.objectContaining({ id: gastoId, monto: 12.5, fecha: '2001-03-15', categoria: categoria.nombre, version: 1 }),
    );

    const r = await new ActualizarGasto(uow).ejecutar(gastoId, { ...datos, monto: 20, version: 1 }, gerente);
    expect(r).toMatchObject({ codigo: 'MSG-116', version: 2 });
    expect(await consultar.detalle(gerente, gastoId)).toMatchObject({ monto: 20, version: 2 });

    const eliminar = new EliminarGasto(uow);
    expect(await eliminar.ejecutar(gastoId, gerente)).toMatchObject({ codigo: 'MSG-119' });
    await expect(eliminar.ejecutar(gastoId, gerente)).rejects.toMatchObject({ codigo: 'MSG-118' });
  });
});
