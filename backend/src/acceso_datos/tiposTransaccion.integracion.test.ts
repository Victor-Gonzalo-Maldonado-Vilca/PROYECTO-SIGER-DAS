import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ActualizarTipoTransaccion } from '../aplicacion/finanzas/ActualizarTipoTransaccion';
import { ConsultarTiposTransaccion } from '../aplicacion/finanzas/ConsultarTiposTransaccion';
import { EliminarTipoTransaccion } from '../aplicacion/finanzas/EliminarTipoTransaccion';
import { RegistrarTipoTransaccion } from '../aplicacion/finanzas/RegistrarTipoTransaccion';
import { Modulos, Rol, type UsuarioAutenticado } from '../dominio/seguridad/permisos';
import { crearFuenteDatos } from './fuenteDatos';
import { ConsultaTiposTransaccionTypeORM } from './repositorios/tiposTransaccion';
import { UnidadDeTrabajoTypeORM } from './UnidadDeTrabajoTypeORM';

// MOD-09 contra PostgreSQL real; solo se borran las filas cuyos ids crea esta corrida.
let ds: DataSource;
let gerente: UsuarioAutenticado;
let uow: UnidadDeTrabajoTypeORM;
let consultar: ConsultarTiposTransaccion;
const creados: number[] = [];

const marca = `ZZTEST ${Date.now()}`;
const tipo = (nombre: string) => ({ nombre: `${marca} ${nombre}`, descripcion: null, estado: 'ACTIVO' });

async function registrar(nombre: string) {
  const r = await new RegistrarTipoTransaccion(uow).ejecutar(tipo(nombre), gerente);
  creados.push(r.tipoId);
  return r;
}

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
  consultar = new ConsultarTiposTransaccion(new ConsultaTiposTransaccionTypeORM(ds));
});

afterAll(async () => {
  await ds.query(`DELETE FROM tab_auditoria WHERE entidad = 'Tab_tipo_transaccion' AND entidad_id = ANY($1)`, [creados]);
  await ds.query(`DELETE FROM tab_tipo_transaccion WHERE id = ANY($1)`, [creados]);
  await ds.destroy();
});

describe('MOD-09 Tipos de transacción (integración)', () => {
  it('ILA-0008: dos registros simultáneos del mismo nombre -> uno se guarda y el otro recibe MSG-18', async () => {
    const resultados = await Promise.allSettled([registrar('Doble'), registrar('DOBLE')]);
    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rechazo = resultados.find((r) => r.status === 'rejected') as PromiseRejectedResult;
    expect(rechazo.reason).toMatchObject({ codigo: 'MSG-18' });
    expect(await consultar.listar(gerente, { nombre: `${marca} doble` })).toHaveLength(1);
  });

  it('ILA-0009 a ILA-0011: filtra, actualiza y elimina con auditoría', async () => {
    const { tipoId, codigoTipo } = await registrar('Alquiler');
    expect(codigoTipo).toBe(`TTR-${String(tipoId).padStart(4, '0')}`);

    const r = await new ActualizarTipoTransaccion(uow).ejecutar(
      tipoId,
      { ...tipo('Alquiler'), estado: 'INACTIVO', version: 1 },
      gerente,
    );
    expect(r).toMatchObject({ codigo: 'MSG-40', version: 2 });
    const nombre = `${marca} Alq`;
    expect(await consultar.listar(gerente, { nombre, estado: 'INACTIVO' })).toMatchObject([{ id: tipoId }]);
    expect(await consultar.listar(gerente, { nombre, estado: 'ACTIVO' })).toEqual([]);

    const eliminar = new EliminarTipoTransaccion(uow);
    expect(await eliminar.ejecutar(tipoId, { motivo: 'Otro' }, gerente)).toMatchObject({ codigo: 'MSG-43' });
    await expect(consultar.detalle(gerente, tipoId)).rejects.toMatchObject({ codigo: 'NO-ENCONTRADO' });
    const [auditoria] = await ds.query(
      `SELECT motivo FROM tab_auditoria WHERE accion = 'ELIMINAR_TIPO_TRANSACCION' AND entidad_id = $1`,
      [tipoId],
    );
    expect(auditoria).toMatchObject({ motivo: 'Otro' });
  });
});
