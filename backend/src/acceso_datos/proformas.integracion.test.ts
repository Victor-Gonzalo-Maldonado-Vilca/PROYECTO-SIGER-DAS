import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { RegistrarOrdenServicio } from '../aplicacion/ordenes/RegistrarOrdenServicio';
import { ConsultarProformas } from '../aplicacion/ventas/ConsultarProformas';
import { GestionarProformas } from '../aplicacion/ventas/GestionarProformas';
import { Modulos, Rol, type UsuarioAutenticado } from '../dominio/seguridad/permisos';
import { crearFuenteDatos } from './fuenteDatos';
import { reiniciarCorrelativos } from './utilPruebas';
import { ConsultaOrdenesTypeORM } from './repositorios/ordenes';
import { ConsultaProformasTypeORM } from './repositorios/proformas';
import { UnidadDeTrabajoTypeORM } from './UnidadDeTrabajoTypeORM';

/**
 * EDU-0021 Proformas (ILA-0083 a ILA-0086) contra PostgreSQL REAL (npm run test:integracion).
 * Datos de prueba: motos con placa «IT..-PF» y su cliente (teléfono 900000021).
 */
const TELEFONO = '900000021';
let ds: DataSource;
let gerente: UsuarioAutenticado;
let vendedor: UsuarioAutenticado;
let gestionar: GestionarProformas;
let consultar: ConsultarProformas;
let productoId: number;
let precio: number;

const MOTOS = `SELECT id FROM tab_moto WHERE placa LIKE 'IT%-PF'`;
const ORDENES = `SELECT id FROM tab_os WHERE moto_id IN (${MOTOS})`;
const CLIENTES = `SELECT id FROM tab_cliente WHERE telefono = '${TELEFONO}'`;
const PROFORMAS = `SELECT id FROM tab_p WHERE orden_id IN (${ORDENES}) OR cliente_id IN (${CLIENTES})`;

async function limpiar() {
  await ds.query(
    `DELETE FROM tab_auditoria
      WHERE (entidad = 'Tab_proforma' AND entidad_id IN (${PROFORMAS}))
         OR (entidad = 'Tab_orden_servicio' AND entidad_id IN (${ORDENES}))`,
  );
  await ds.query(`DELETE FROM tab_p WHERE id IN (${PROFORMAS})`); // tab_dp en cascada
  await ds.query(`DELETE FROM tab_trazabilidad WHERE orden_id IN (${ORDENES})`);
  await ds.query(`DELETE FROM tab_os WHERE id IN (${ORDENES})`);
  await ds.query(`DELETE FROM tab_moto WHERE id IN (${MOTOS})`);
  await ds.query(`DELETE FROM tab_cliente WHERE telefono = $1`, [TELEFONO]);
  // Devuelve los correlativos al último N.° realmente usado (sin huecos en la BD de desarrollo).
  await reiniciarCorrelativos(ds);
}

async function crearOrden(placa: string): Promise<number> {
  const r = await new RegistrarOrdenServicio(new UnidadDeTrabajoTypeORM(ds)).ejecutar(
    { nombresCliente: 'Cliente IT Proformas', telefono: TELEFONO, placa, tipoServicio: 'REPARACION', descripcion: 'Prueba IT' },
    { ...gerente, modulos: [Modulos.ORDENES_SERVICIO] },
  );
  return r.ordenId;
}

const partidas = () => [
  { tipo: 'REPUESTO', productoId, cantidad: 2 },
  { tipo: 'SERVICIO', descripcion: 'Mano de obra IT', cantidad: 1, costoUnitario: '50' },
];
const estadoOrden = async (id: number) => String((await ds.query(`SELECT estado FROM tab_os WHERE id = $1`, [id]))[0].estado);

beforeAll(async () => {
  ds = crearFuenteDatos();
  await ds.initialize();
  const usuario = async (nombre: string, rol: Rol): Promise<UsuarioAutenticado> => {
    const [u] = await ds.query(`SELECT id FROM tab_usuario WHERE usuario = $1`, [nombre]);
    return { id: Number(u.id), usuario: nombre, nombreCompleto: nombre, rol, modulos: [Modulos.VENTAS] };
  };
  gerente = await usuario('gerente', Rol.GERENTE);
  vendedor = await usuario('vendedor', Rol.VENDEDOR);
  const [p] = await ds.query(
    `SELECT p.id, p.precio_venta FROM tab_producto p JOIN tab_categoria c ON c.id = p.categoria_id
      WHERE c.tipo IN ('REPUESTOS', 'ACCESORIOS') ORDER BY p.id LIMIT 1`,
  );
  productoId = Number(p.id);
  precio = Number(p.precio_venta);
});

beforeEach(async () => {
  await limpiar();
  gestionar = new GestionarProformas(new UnidadDeTrabajoTypeORM(ds));
  consultar = new ConsultarProformas(new ConsultaProformasTypeORM(ds), new ConsultaOrdenesTypeORM(ds));
});

afterAll(async () => {
  await limpiar();
  await ds.destroy();
});

describe('Proformas contra db_siger', () => {
  it('ILA-0083 + ILA-0084: registra cabecera y partidas en una transacción y la consulta', async () => {
    const ordenId = await crearOrden('IT01-PF');
    const r = await gestionar.registrar({ ordenId, items: partidas() }, vendedor);

    expect(r.nroProforma).toMatch(/^PRO-\d{4}-\d{4,}$/);
    expect(r.total).toBe(2 * precio + 50);
    const [cab] = await ds.query(`SELECT estado, habilitar_facturacion, total::float AS total FROM tab_p WHERE id = $1`, [r.id]);
    expect(cab).toEqual({ estado: 'PENDIENTE', habilitar_facturacion: false, total: 2 * precio + 50 });
    expect(await ds.query(`SELECT tipo_item FROM tab_dp WHERE proforma_id = $1 ORDER BY id`, [r.id])).toEqual([
      { tipo_item: 'REPUESTO' },
      { tipo_item: 'SERVICIO' },
    ]);

    // La orden ya no figura en SEL-04 (tiene proforma activa)
    expect((await consultar.ordenesPresupuestables(vendedor)).some((o) => o.id === ordenId)).toBe(false);
    // TBL-14 por N.° y por estado; detalle con desglose
    const lista = await consultar.listar(vendedor, r.nroProforma, 'PENDIENTE');
    expect(lista).toEqual([expect.objectContaining({ id: r.id, editable: true, eliminable: false })]);
    const detalle = await consultar.detalle(vendedor, r.id);
    expect(detalle.partidas).toHaveLength(2);
    expect(detalle.total).toBe(r.total);
  });

  it('dos proformas simultáneas para la misma orden: solo una se registra', async () => {
    const ordenId = await crearOrden('IT02-PF');
    const resultados = await Promise.allSettled([
      gestionar.registrar({ ordenId, items: partidas() }, vendedor),
      gestionar.registrar({ ordenId, items: partidas() }, gerente),
    ]);
    expect(resultados.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    const rechazo = resultados.find((x) => x.status === 'rejected') as PromiseRejectedResult;
    expect(rechazo.reason).toMatchObject({ codigo: 'PROFORMA-ACTIVA' });
  });

  it('ILA-0085: aprobar habilita la facturación y pasa la orden a Por Entregar', async () => {
    const ordenId = await crearOrden('IT03-PF');
    const { id } = await gestionar.registrar({ ordenId, items: partidas() }, vendedor);
    const r = await gestionar.actualizar(id, { estado: 'APROBADA', version: 1, items: partidas() }, vendedor);

    expect(r.ordenPorEntregar).toBeTruthy();
    expect(await estadoOrden(ordenId)).toBe('POR_ENTREGAR');
    const [cab] = await ds.query(`SELECT habilitar_facturacion, version FROM tab_p WHERE id = $1`, [id]);
    expect(cab).toEqual({ habilitar_facturacion: true, version: 2 });
    const traza = await ds.query(
      `SELECT estado_anterior, estado_nuevo FROM tab_trazabilidad WHERE orden_id = $1 ORDER BY id DESC LIMIT 1`,
      [ordenId],
    );
    expect(traza).toEqual([{ estado_anterior: 'RECEPCIONADO', estado_nuevo: 'POR_ENTREGAR' }]);
  });

  it('ILA-0085: rechazar libera la orden para un nuevo presupuesto; editar reescribe las partidas', async () => {
    const ordenId = await crearOrden('IT04-PF');
    const { id } = await gestionar.registrar({ ordenId, items: partidas() }, vendedor);
    await gestionar.actualizar(
      id,
      { estado: 'PENDIENTE', version: 1, items: [{ tipo: 'SERVICIO', descripcion: 'Solo revisión', cantidad: 1, costoUnitario: 30 }] },
      vendedor,
    );
    expect(await ds.query(`SELECT descripcion FROM tab_dp WHERE proforma_id = $1`, [id])).toEqual([
      { descripcion: 'Solo revisión' },
    ]);

    await gestionar.actualizar(id, { estado: 'RECHAZADA', version: 2, items: partidas() }, vendedor);
    expect(await estadoOrden(ordenId)).toBe('RECEPCIONADO');
    const nueva = await gestionar.registrar({ ordenId, items: partidas() }, vendedor);
    expect(nueva.id).not.toBe(id);
  });

  it('ILA-0086: el gerente elimina una Pendiente o Rechazada (con sus partidas), no una Aprobada', async () => {
    const ordenId = await crearOrden('IT05-PF');
    const { id } = await gestionar.registrar({ ordenId, items: partidas() }, vendedor);
    await gestionar.eliminar(id, gerente);
    expect(await ds.query(`SELECT 1 FROM tab_dp WHERE proforma_id = $1`, [id])).toHaveLength(0);
    expect(await ds.query(`SELECT 1 FROM tab_p WHERE id = $1`, [id])).toHaveLength(0);

    const otra = await gestionar.registrar({ ordenId, items: partidas() }, vendedor);
    await gestionar.actualizar(otra.id, { estado: 'APROBADA', version: 1, items: partidas() }, vendedor);
    await expect(gestionar.eliminar(otra.id, gerente)).rejects.toMatchObject({ codigo: 'MSG-16' });
  });

  it('proforma solo con cliente (sin orden)', async () => {
    await crearOrden('IT06-PF'); // crea el cliente de prueba
    const [c] = await ds.query(`SELECT id FROM tab_cliente WHERE telefono = $1`, [TELEFONO]);
    const r = await gestionar.registrar({ clienteId: Number(c.id), items: partidas() }, vendedor);
    const detalle = await consultar.detalle(vendedor, r.id);
    expect(detalle).toMatchObject({ ordenId: null, nroOrden: null, cliente: 'Cliente IT Proformas' });
  });
});
