import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ActualizarOrdenServicio } from '../aplicacion/ordenes/ActualizarOrdenServicio';
import { ConsultarConformidades } from '../aplicacion/ordenes/ConsultarConformidades';
import { ConsultarOrdenes } from '../aplicacion/ordenes/ConsultarOrdenes';
import { EliminarOrdenServicio } from '../aplicacion/ordenes/EliminarOrdenServicio';
import { GestionarConformidad } from '../aplicacion/ordenes/GestionarConformidad';
import { RegistrarConformidadServicio } from '../aplicacion/ordenes/RegistrarConformidadServicio';
import { Modulos, Rol, type UsuarioAutenticado } from '../dominio/seguridad/permisos';
import { crearFuenteDatos } from './fuenteDatos';
import { ConsultaConformidadesTypeORM, ConsultaOrdenesTypeORM } from './repositorios/ordenes';
import { UnidadDeTrabajoTypeORM } from './UnidadDeTrabajoTypeORM';
import { reiniciarCorrelativos } from './utilPruebas';

/** ILA-0002 a ILA-0004 y ILA-0076 a ILA-0078 contra PostgreSQL real (prefijo IF4). */
const FIRMA =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const DOC = '99999941';

let ds: DataSource;
let usuario: UsuarioAutenticado;
let contador = 0;
let uow: UnidadDeTrabajoTypeORM;

async function crearOrden(estado = 'RECEPCIONADO', conProforma = false): Promise<number> {
  contador += 1;
  const [{ id: clienteId }] = await ds.query(`SELECT id FROM tab_cliente WHERE numero_documento = $1`, [DOC]);
  const [{ id: motoId }] = await ds.query(
    `INSERT INTO tab_moto (placa, marca, modelo, anio, color, numero_motor, numero_chasis, cliente_id)
     VALUES ($1, 'Prueba', 'F4', 2024, 'Negro', $2, $3, $4) RETURNING id`,
    [`F4-${contador}${contador}A`, `IF4-MOT-${contador}`, `IF4-CHS-${contador}`, clienteId],
  );
  const [{ id: ordenId }] = await ds.query(
    `INSERT INTO tab_os (tipo_servicio, descripcion, estado, cliente_id, moto_id)
     VALUES ('REPARACION', 'Orden fase 4', $1, $2, $3) RETURNING id`,
    [estado, clienteId, motoId],
  );
  await ds.query(`INSERT INTO tab_trazabilidad (orden_id, estado_anterior, estado_nuevo, usuario_id) VALUES ($1, NULL, $2, $3)`, [ordenId, estado, usuario.id]);
  if (conProforma) {
    const [{ id: p }] = await ds.query(`INSERT INTO tab_p (estado, total, cliente_id, orden_id) VALUES ('APROBADA', 50, $1, $2) RETURNING id`, [clienteId, ordenId]);
    await ds.query(`INSERT INTO tab_dp (proforma_id, tipo_item, descripcion, cantidad, costo_unit, subtotal) VALUES ($1, 'SERVICIO', 'Revisión', 1, 50, 50)`, [p]);
  }
  return Number(ordenId);
}

const ORDENES = `SELECT os.id FROM tab_os os JOIN tab_moto m ON m.id = os.moto_id WHERE m.numero_motor LIKE 'IF4-%'`;

async function limpiar() {
  await ds.query(`DELETE FROM tab_auditoria WHERE detalle::text LIKE '%ILA-0004%' AND detalle::text LIKE '%Orden fase 4%' OR (accion IN ('ACTUALIZAR_CONFORMIDAD','ELIMINAR_CONFORMIDAD') AND entidad_id IN (SELECT id FROM tab_cs WHERE orden_id IN (${ORDENES})))`);
  await ds.query(`DELETE FROM tab_cs WHERE orden_id IN (${ORDENES})`);
  await ds.query(`DELETE FROM tab_p WHERE orden_id IN (${ORDENES})`);
  await ds.query(`DELETE FROM tab_os WHERE id IN (${ORDENES})`);
  await ds.query(`DELETE FROM tab_moto WHERE numero_motor LIKE 'IF4-%'`);
  await reiniciarCorrelativos(ds);
}

const cuenta = async (sql: string, p: unknown[]) => Number((await ds.query(sql, p))[0].n);
const estadoDe = async (id: number) => String((await ds.query(`SELECT estado FROM tab_os WHERE id = $1`, [id]))[0].estado);

async function conformidad(ordenId: number): Promise<number> {
  const r = await new RegistrarConformidadServicio(uow).ejecutar({ ordenId, kilometraje: 100, firma: FIRMA }, usuario);
  return r.conformidadId;
}

beforeAll(async () => {
  ds = crearFuenteDatos();
  await ds.initialize();
  uow = new UnidadDeTrabajoTypeORM(ds);
  const [g] = await ds.query(`SELECT id FROM tab_usuario WHERE usuario = 'gerente'`);
  usuario = { id: Number(g.id), usuario: 'gerente', nombreCompleto: 'Gerente', rol: Rol.GERENTE, modulos: [Modulos.ORDENES_SERVICIO] };
  await ds.query(
    `INSERT INTO tab_cliente (tipo_documento, numero_documento, nombre_razon_social)
     VALUES ('DNI', $1, 'Cliente fase 4') ON CONFLICT (numero_documento) DO NOTHING`,
    [DOC],
  );
});
beforeEach(limpiar);
afterAll(async () => {
  await limpiar();
  await ds.query(`DELETE FROM tab_cliente WHERE numero_documento = $1`, [DOC]);
  await ds.destroy();
});

describe('ILA-0004 eliminar orden contra db_siger', () => {
  it('borra la orden Recepcionado con su historial y deja la auditoría con el motivo', async () => {
    const id = await crearOrden();
    await new EliminarOrdenServicio(uow).ejecutar(id, { motivo: 'REGISTRO_DUPLICADO' }, usuario);
    expect(await cuenta(`SELECT COUNT(*) AS n FROM tab_os WHERE id = $1`, [id])).toBe(0);
    expect(await cuenta(`SELECT COUNT(*) AS n FROM tab_trazabilidad WHERE orden_id = $1`, [id])).toBe(0);
    expect(await cuenta(`SELECT COUNT(*) AS n FROM tab_auditoria WHERE accion = 'ELIMINAR_ORDEN_SERVICIO' AND entidad_id = $1 AND motivo = 'Registro duplicado'`, [id])).toBe(1);
  });

  it('MSG-33 con otro estado y MSG-34 con proforma; en ambos casos la orden sigue', async () => {
    const enProceso = await crearOrden('EN_PROCESO');
    const conProforma = await crearOrden('RECEPCIONADO', true);
    const caso = new EliminarOrdenServicio(uow);
    await expect(caso.ejecutar(enProceso, { motivo: 'OTRO' }, usuario)).rejects.toMatchObject({ codigo: 'MSG-33' });
    await expect(caso.ejecutar(conProforma, { motivo: 'OTRO' }, usuario)).rejects.toMatchObject({ codigo: 'MSG-34' });
    expect(await cuenta(`SELECT COUNT(*) AS n FROM tab_os WHERE id IN ($1, $2)`, [enProceso, conProforma])).toBe(2);
  });

  it('MSG-31 si la orden no existe', async () => {
    await expect(new EliminarOrdenServicio(uow).ejecutar(2147483000, { motivo: 'OTRO' }, usuario)).rejects.toMatchObject({ codigo: 'MSG-31' });
  });
});

describe('ILA-0003 placa y ILA-0002 detalle contra db_siger', () => {
  const datos = (extra: Record<string, unknown>) => ({
    nombresCliente: 'Cliente fase 4', telefono: '959123456', color: 'Rojo', modelo: 'F4',
    tipoServicio: 'REPARACION', descripcion: 'Orden fase 4', estado: 'RECEPCIONADO', ...extra,
  });

  it('corrige la placa y rechaza una placa ya usada por otra moto (MSG-30)', async () => {
    const a = await crearOrden();
    const b = await crearOrden();
    const detalleB = await new ConsultarOrdenes(new ConsultaOrdenesTypeORM(ds)).detalle(usuario, b);
    const caso = new ActualizarOrdenServicio(uow);
    await caso.ejecutar(a, datos({ placa: 'zz-9999', version: 1 }), usuario);
    expect(String((await ds.query(`SELECT m.placa FROM tab_os os JOIN tab_moto m ON m.id = os.moto_id WHERE os.id = $1`, [a]))[0].placa)).toBe('ZZ-9999');
    await expect(caso.ejecutar(b, datos({ placa: 'ZZ-9999', version: detalleB.version }), usuario)).rejects.toMatchObject({ codigo: 'MSG-30' });
  });

  it('con firma de conformidad la placa no cambia y el detalle muestra la firma', async () => {
    const id = await crearOrden('EN_PROCESO', true);
    await conformidad(id);
    const consulta = new ConsultarOrdenes(new ConsultaOrdenesTypeORM(ds));
    const d = await consulta.detalle(usuario, id);
    expect(d.conformidad?.nroConformidad).toMatch(/^CS-/);
    await expect(
      new ActualizarOrdenServicio(uow).ejecutar(id, datos({ placa: 'QQ-1234', estado: 'FINALIZADO', version: d.version }), usuario),
    ).rejects.toMatchObject({ codigo: 'ORDEN-CON-FIRMAS' });
  });
});

describe('ILA-0076 a ILA-0078 conformidad contra db_siger', () => {
  it('filtra por texto y rango de fechas con el día final incluido', async () => {
    const id = await crearOrden('EN_PROCESO', true);
    await conformidad(id);
    const consulta = new ConsultarConformidades(new ConsultaConformidadesTypeORM(ds));
    const hoy = new Date().toISOString().slice(0, 10);
    const placa = String((await ds.query(`SELECT m.placa FROM tab_os os JOIN tab_moto m ON m.id = os.moto_id WHERE os.id = $1`, [id]))[0].placa);
    expect((await consulta.listar(usuario, { texto: placa, desde: '2000-01-01', hasta: '2100-01-01' })).total).toBe(1);
    expect((await consulta.listar(usuario, { texto: placa, desde: '2000-01-01', hasta: '2100-01-01' })).filas[0].placa).toBe(placa);
    expect((await consulta.listar(usuario, { texto: placa, hasta: hoy })).total).toBe(1);
    expect((await consulta.listar(usuario, { texto: placa, desde: '2000-01-01', hasta: '2000-12-31' })).total).toBe(0);
    await expect(consulta.listar(usuario, { desde: '2026-02-01', hasta: '2026-01-01' })).rejects.toMatchObject({ codigo: 'RANGO-FECHAS' });
  });

  it('actualiza kilometraje y observaciones; una versión vieja da MSG-07 sin cambios', async () => {
    const id = await crearOrden('EN_PROCESO', true);
    const csId = await conformidad(id);
    const caso = new GestionarConformidad(uow);
    const r = await caso.actualizar(csId, { version: 1, kilometraje: 250, observaciones: 'aclaración' }, usuario);
    expect(r.version).toBe(2);
    await expect(caso.actualizar(csId, { version: 1, kilometraje: 999 }, usuario)).rejects.toMatchObject({ codigo: 'MSG-07' });
    const d = await new ConsultaConformidadesTypeORM(ds).detalle(csId);
    expect(d).toMatchObject({ kilometraje: 250, observaciones: 'aclaración', version: 2, precioTotal: 50, eliminable: true });
  });

  it('eliminar devuelve la orden a POR_ENTREGAR con historial; con comprobante vinculado da MSG-08', async () => {
    const id = await crearOrden('EN_PROCESO', true);
    const csId = await conformidad(id);
    expect(await estadoDe(id)).toBe('FINALIZADO');
    await new GestionarConformidad(uow).eliminar(csId, usuario);
    expect(await cuenta(`SELECT COUNT(*) AS n FROM tab_cs WHERE id = $1`, [csId])).toBe(0);
    expect(await estadoDe(id)).toBe('POR_ENTREGAR');
    expect(await cuenta(`SELECT COUNT(*) AS n FROM tab_trazabilidad WHERE orden_id = $1 AND estado_anterior = 'FINALIZADO' AND estado_nuevo = 'POR_ENTREGAR'`, [id])).toBe(1);

    const otra = await crearOrden('EN_PROCESO', true);
    const cs2 = await conformidad(otra);
    await ds.query(`UPDATE tab_os SET estado = 'ENTREGADO' WHERE id = $1`, [otra]);
    await expect(new GestionarConformidad(uow).eliminar(cs2, usuario)).rejects.toMatchObject({ codigo: 'MSG-08' });
    expect(await cuenta(`SELECT COUNT(*) AS n FROM tab_cs WHERE id = $1`, [cs2])).toBe(1);
  });
});
