import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EliminarVentaMoto } from '../aplicacion/ventas/EliminarVentaMoto';
import { GenerarComprobanteVentaMoto } from '../aplicacion/ventas/GenerarComprobanteVentaMoto';
import { ListarVentasMoto } from '../aplicacion/ventas/ListarVentasMoto';
import { RegistrarVentaMoto } from '../aplicacion/ventas/RegistrarVentaMoto';
import { Modulos, Rol, type UsuarioAutenticado } from '../dominio/seguridad/permisos';
import { crearFuenteDatos } from './fuenteDatos';
import { ConsultaVentasMotoTypeORM } from './repositorios/ventas';
import { UnidadDeTrabajoTypeORM } from './UnidadDeTrabajoTypeORM';

/** ILA-0013 (filtros) e ILA-0015 (eliminar venta y moto) contra PostgreSQL real. */
const PREFIJO = 'IE-';
let ds: DataSource;
let gerente: UsuarioAutenticado;
let clienteId: number;
let contador = 0;

const moto = (sufijo: string) => ({
  marca: 'Prueba',
  modelo: 'Eliminar',
  anio: 2026,
  color: 'Azul',
  numeroMotor: `${PREFIJO}MOT-${sufijo}`,
  numeroChasis: `${PREFIJO}CHS-${sufijo}`,
  precio: '5000.00',
});

const nuevaVenta = async (conCliente = false) => {
  contador += 1;
  const r = await new RegistrarVentaMoto(new UnidadDeTrabajoTypeORM(ds)).ejecutar(moto(String(contador)), gerente);
  if (conCliente) await ds.query(`UPDATE tab_venta_moto SET cliente_id = $2, estado = 'CON_CLIENTE' WHERE id = $1`, [r.ventaId, clienteId]);
  return r;
};
const cuenta = async (tabla: 'tab_venta_moto' | 'tab_moto', id: number) =>
  Number((await ds.query(`SELECT COUNT(*) AS n FROM ${tabla} WHERE id = $1`, [id]))[0].n);
const motoDe = async (ventaId: number) => Number((await ds.query(`SELECT moto_id FROM tab_venta_moto WHERE id = $1`, [ventaId]))[0].moto_id);

async function limpiar() {
  const motos = `SELECT id FROM tab_moto WHERE numero_motor LIKE '${PREFIJO}%'`;
  const ventas = `SELECT id FROM tab_venta_moto WHERE moto_id IN (${motos})`;
  await ds.query(`DELETE FROM tab_comprobante_oficial WHERE tipo_transaccion = 'VENTA_MOTO' AND transaccion_id IN (${ventas})`);
  await ds.query(`DELETE FROM tab_auditoria WHERE accion IN ('ELIMINAR_VENTA_MOTO', 'GENERAR_COMPROBANTE_VENTA_MOTO') AND detalle::text LIKE '%${PREFIJO}%'`);
  await ds.query(`DELETE FROM tab_venta_moto WHERE moto_id IN (${motos})`);
  await ds.query(`DELETE FROM tab_moto WHERE numero_motor LIKE '${PREFIJO}%'`);
}

beforeAll(async () => {
  ds = crearFuenteDatos();
  await ds.initialize();
  const [g] = await ds.query(`SELECT id FROM tab_usuario WHERE usuario = 'gerente'`);
  gerente = { id: Number(g.id), usuario: 'gerente', nombreCompleto: 'Gerente', rol: Rol.GERENTE, modulos: [Modulos.VENTAS] };
  [{ id: clienteId }] = await ds.query(
    `INSERT INTO tab_cliente (tipo_documento, numero_documento, nombre_razon_social) VALUES ('DNI', '99999915', 'Comprador IE')
     ON CONFLICT (numero_documento) DO UPDATE SET nombre_razon_social = EXCLUDED.nombre_razon_social RETURNING id`,
  );
  await limpiar();
});

afterAll(async () => {
  await limpiar();
  await ds.query(`DELETE FROM tab_cliente WHERE id = $1`, [clienteId]);
  await ds.destroy();
});

describe('ILA-0015 eliminar venta de moto contra db_siger', () => {
  it('borra la venta y su moto, libera motor y chasis y audita', async () => {
    const v = await nuevaVenta();
    const motoId = await motoDe(v.ventaId);
    const r = await new EliminarVentaMoto(new UnidadDeTrabajoTypeORM(ds)).ejecutar(v.ventaId, gerente);

    expect(r.codigo).toBe('MSG-53');
    expect(await cuenta('tab_venta_moto', v.ventaId)).toBe(0);
    expect(await cuenta('tab_moto', motoId)).toBe(0);
    const [aud] = await ds.query(`SELECT detalle FROM tab_auditoria WHERE accion = 'ELIMINAR_VENTA_MOTO' AND entidad_id = $1`, [v.ventaId]);
    expect(aud.detalle).toMatchObject({ ilacion: 'ILA-0015', nroVenta: v.nroVenta });
    // el motor liberado se puede volver a registrar
    await expect(
      new RegistrarVentaMoto(new UnidadDeTrabajoTypeORM(ds)).ejecutar(moto(String(contador)), gerente),
    ).resolves.toMatchObject({ codigo: 'MSG-48' });
  });

  it('MSG-51 con un comprobante «Listo»: no borra venta ni moto', async () => {
    const v = await nuevaVenta(true);
    await new GenerarComprobanteVentaMoto(new UnidadDeTrabajoTypeORM(ds)).ejecutar({ ventaId: v.ventaId }, gerente);
    const motoId = await motoDe(v.ventaId);
    const caso = new EliminarVentaMoto(new UnidadDeTrabajoTypeORM(ds));

    await expect(caso.verificar(v.ventaId, gerente)).rejects.toMatchObject({ codigo: 'MSG-51' });
    await expect(caso.ejecutar(v.ventaId, gerente)).rejects.toMatchObject({ codigo: 'MSG-51' });
    expect(await cuenta('tab_venta_moto', v.ventaId)).toBe(1);
    expect(await cuenta('tab_moto', motoId)).toBe(1);
  });

  it('una venta que no existe responde NO-ENCONTRADO', async () => {
    await expect(new EliminarVentaMoto(new UnidadDeTrabajoTypeORM(ds)).ejecutar(999999999, gerente)).rejects.toMatchObject({
      codigo: 'NO-ENCONTRADO',
    });
  });
});

describe('ILA-0013 filtros del listado contra db_siger', () => {
  it('filtra por venta, motor, chasis y cliente, y responde MSG-50 sin coincidencias', async () => {
    const a = await nuevaVenta(true);
    await nuevaVenta();
    const caso = new ListarVentasMoto(new ConsultaVentasMotoTypeORM(ds));
    const n = contador - 1;

    expect((await caso.listado(gerente, { nroVenta: a.nroVenta })).ventas.map((x) => x.id)).toContain(a.ventaId);
    expect((await caso.listado(gerente, { numeroMotor: `${PREFIJO}MOT-${n}` })).total).toBe(1);
    expect((await caso.listado(gerente, { numeroChasis: `${PREFIJO}CHS-${n}` })).total).toBe(1);
    expect((await caso.listado(gerente, { cliente: 'Comprador IE', numeroMotor: `${PREFIJO}MOT-${n}` })).total).toBe(1);
    const vacio = await caso.listado(gerente, { numeroMotor: 'NO-EXISTE-XYZ' });
    expect(vacio.mensaje?.codigo).toBe('MSG-50');
  });
});
