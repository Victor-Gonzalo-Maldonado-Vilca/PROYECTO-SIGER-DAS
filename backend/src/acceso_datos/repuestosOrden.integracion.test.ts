import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ConsultarInventario } from '../aplicacion/inventario/ConsultarInventario';
import { GestionarCategorias } from '../aplicacion/inventario/GestionarCategorias';
import { RegistrarMovimientos } from '../aplicacion/inventario/RegistrarMovimientos';
import { ConsultarOrdenes } from '../aplicacion/ordenes/ConsultarOrdenes';
import { ImputarRepuestosOrden } from '../aplicacion/ordenes/ImputarRepuestosOrden';
import { ModificarRepuestosOrden } from '../aplicacion/ordenes/ModificarRepuestosOrden';
import { RegistrarOrdenServicio } from '../aplicacion/ordenes/RegistrarOrdenServicio';
import { Modulos, Rol, type UsuarioAutenticado } from '../dominio/seguridad/permisos';
import { crearFuenteDatos } from './fuenteDatos';
import { ConsultaInventarioTypeORM } from './repositorios/inventario';
import { ConsultaOrdenesTypeORM } from './repositorios/ordenes';
import { UnidadDeTrabajoTypeORM } from './UnidadDeTrabajoTypeORM';

/**
 * ILA-0005 (CU-TAL-05 + CU-TAL-09) contra PostgreSQL REAL (pnpm test:integracion).
 * Datos de prueba: categoría «ITR …», códigos de barras «ITR-…», placas «IT..-RP».
 */
let ds: DataSource;
let uow: UnidadDeTrabajoTypeORM;
let gerente: UsuarioAutenticado;
let imputar: ImputarRepuestosOrden;

const TELEFONO = '900000005';
const PRODUCTOS = `SELECT id FROM tab_producto WHERE codigo_barras LIKE 'ITR-%'`;
const MOTOS = `SELECT id FROM tab_moto WHERE placa LIKE 'IT%-RP'`;
const ORDENES = `SELECT id FROM tab_os WHERE moto_id IN (${MOTOS})`;

async function limpiar() {
  await ds.query(
    `DELETE FROM tab_auditoria
      WHERE (entidad = 'Tab_orden_servicio' AND entidad_id IN (${ORDENES}))
         OR (entidad = 'Tab_movimiento_producto'
             AND entidad_id IN (SELECT id FROM tab_movimiento_producto WHERE producto_id IN (${PRODUCTOS})))
         OR (entidad = 'Tab_categoria' AND entidad_id IN (SELECT id FROM tab_categoria WHERE nombre LIKE 'ITR %'))`,
  );
  await ds.query(`DELETE FROM tab_dor WHERE orden_id IN (${ORDENES}) OR producto_id IN (${PRODUCTOS})`);
  await ds.query(`DELETE FROM tab_movimiento_producto WHERE producto_id IN (${PRODUCTOS}) OR orden_id IN (${ORDENES})`);
  await ds.query(`DELETE FROM tab_alerta_stock WHERE producto_id IN (${PRODUCTOS})`);
  await ds.query(`DELETE FROM tab_umbral_stock WHERE producto_id IN (${PRODUCTOS})`);
  await ds.query(`DELETE FROM tab_producto WHERE id IN (${PRODUCTOS})`);
  await ds.query(`DELETE FROM tab_categoria WHERE nombre LIKE 'ITR %'`);
  await ds.query(`DELETE FROM tab_trazabilidad WHERE orden_id IN (${ORDENES})`);
  await ds.query(`DELETE FROM tab_os WHERE id IN (${ORDENES})`);
  await ds.query(`DELETE FROM tab_moto WHERE id IN (${MOTOS})`);
  await ds.query(`DELETE FROM tab_cliente WHERE telefono = $1`, [TELEFONO]);
  // Devuelve el correlativo al último N.° realmente usado.
  await ds.query(
    `UPDATE tab_correlativo_anual SET ultimo_numero = COALESCE(
       (SELECT MAX(SPLIT_PART(nro_orden, '-', 3)::INT) FROM tab_os
         WHERE nro_orden LIKE 'ORD-' || anio || '-%'), 0)
      WHERE entidad = 'ORDEN_SERVICIO'`,
  );
}

async function crearOrden(placa: string): Promise<number> {
  const r = await new RegistrarOrdenServicio(uow).ejecutar(
    {
      nombresCliente: 'Cliente IT Repuestos',
      telefono: TELEFONO,
      placa,
      tipoServicio: 'REPARACION',
      descripcion: 'Prueba de integración ILA-0005',
    },
    gerente,
  );
  return r.ordenId;
}

/** Crea un repuesto con stock inicial y precio de venta; devuelve su id. */
async function crearRepuesto(categoriaId: number, n: number, stock: number, precio: string, umbral = ''): Promise<number> {
  const r = await new RegistrarMovimientos(uow).entrada(
    {
      esNuevo: true,
      nombre: `ITR Repuesto ${n}`,
      categoriaId,
      codigoBarras: `ITR-000${n}`,
      stockMinimo: umbral,
      precioVenta: precio,
      cantidad: String(stock),
    },
    gerente,
  );
  return r.productoId;
}

const stockDe = async (id: number) => Number((await ds.query(`SELECT stock_actual FROM tab_producto WHERE id = $1`, [id]))[0].stock_actual);

let bujia: number;
let aceite: number;

beforeAll(async () => {
  ds = crearFuenteDatos();
  await ds.initialize();
  uow = new UnidadDeTrabajoTypeORM(ds);
  imputar = new ImputarRepuestosOrden(uow);
  const [g] = await ds.query(`SELECT id FROM tab_usuario WHERE usuario = 'gerente'`);
  gerente = {
    id: Number(g.id),
    usuario: 'gerente',
    nombreCompleto: 'Gerente',
    rol: Rol.GERENTE,
    modulos: [Modulos.ORDENES_SERVICIO, Modulos.INVENTARIO],
  };
});

beforeEach(async () => {
  await limpiar();
  const { categoriaId } = await new GestionarCategorias(uow).registrar(
    { nombre: 'ITR Motor', tipo: 'REPUESTOS', subcategoria: 'REPUESTO' },
    gerente,
  );
  bujia = await crearRepuesto(categoriaId, 1, 5, '18.50', '2');
  aceite = await crearRepuesto(categoriaId, 2, 2, '52');
});

afterAll(async () => {
  await limpiar();
  await ds.destroy();
});

describe('ILA-0005 contra db_siger', () => {
  it('descuenta el stock, graba tab_DOR y la salida del kardex vinculada a la orden en una transacción', async () => {
    const ordenId = await crearOrden('IT01-RP');
    const r = await imputar.ejecutar(
      ordenId,
      { items: [{ productoId: bujia, cantidad: 3 }, { productoId: aceite, cantidad: 2 }] },
      gerente,
    );

    expect(r).toMatchObject({ codigo: 'LBL-01', estado: 'RECEPCIONADO', total: 159.5 });
    expect(r.alertas).toHaveLength(1); // la bujía quedó en su mínimo (2) -> MSG-170
    expect(await stockDe(bujia)).toBe(2);
    expect(await stockDe(aceite)).toBe(0);

    const dor = await ds.query(
      `SELECT producto_id, cantidad, precio_unitario::float AS precio, subtotal::float AS subtotal
         FROM tab_dor WHERE orden_id = $1 ORDER BY producto_id`,
      [ordenId],
    );
    expect(dor).toEqual([
      { producto_id: bujia, cantidad: 3, precio: 18.5, subtotal: 55.5 },
      { producto_id: aceite, cantidad: 2, precio: 52, subtotal: 104 },
    ]);

    const salidas = await ds.query(
      `SELECT producto_id, cantidad, stock_resultante FROM tab_movimiento_producto
        WHERE orden_id = $1 AND tipo = 'SALIDA' ORDER BY producto_id`,
      [ordenId],
    );
    expect(salidas).toEqual([
      { producto_id: bujia, cantidad: 3, stock_resultante: 2 },
      { producto_id: aceite, cantidad: 2, stock_resultante: 0 },
    ]);

    // El kardex (CU-INV-06) muestra la orden que consumió el repuesto
    const kardex = await new ConsultarInventario(new ConsultaInventarioTypeORM(ds)).kardex(gerente, bujia);
    expect(kardex.movimientos[0]).toMatchObject({ tipo: 'SALIDA', cantidad: 3, ordenServicio: r.nroOrden });

    // INT-005: repuestos asignados y total
    const vista = await new ConsultarOrdenes(new ConsultaOrdenesTypeORM(ds)).repuestos(gerente, ordenId);
    expect(vista).toMatchObject({ admiteRepuestos: true, total: 159.5 });
    expect(vista.items).toHaveLength(2);
  });

  it('con stock insuficiente revierte todo: ni stock, ni kardex, ni tab_DOR (RN-TAL-19)', async () => {
    const ordenId = await crearOrden('IT02-RP');
    await expect(
      imputar.ejecutar(ordenId, { items: [{ productoId: bujia, cantidad: 1 }, { productoId: aceite, cantidad: 3 }] }, gerente),
    ).rejects.toMatchObject({ codigo: 'STOCK-INSUFICIENTE', campo: `producto-${aceite}` });

    expect(await stockDe(bujia)).toBe(5);
    expect(await stockDe(aceite)).toBe(2);
    expect(await ds.query(`SELECT 1 FROM tab_dor WHERE orden_id = $1`, [ordenId])).toHaveLength(0);
    expect(await ds.query(`SELECT 1 FROM tab_movimiento_producto WHERE orden_id = $1`, [ordenId])).toHaveLength(0);
  });

  it('dos órdenes que piden el mismo repuesto a la vez nunca dejan stock negativo (RNF-0008)', async () => {
    const orden1 = await crearOrden('IT03-RP');
    const orden2 = await crearOrden('IT04-RP');
    const resultados = await Promise.allSettled([
      imputar.ejecutar(orden1, { items: [{ productoId: bujia, cantidad: 3 }] }, gerente),
      imputar.ejecutar(orden2, { items: [{ productoId: bujia, cantidad: 3 }] }, gerente),
    ]);

    expect(resultados.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    const rechazo = resultados.find((x) => x.status === 'rejected') as PromiseRejectedResult;
    expect(rechazo.reason).toMatchObject({ codigo: 'STOCK-INSUFICIENTE' });
    expect(await stockDe(bujia)).toBe(2);
  });

  it('una segunda imputación del mismo repuesto suma la cantidad al renglón', async () => {
    const ordenId = await crearOrden('IT05-RP');
    await imputar.ejecutar(ordenId, { items: [{ productoId: bujia, cantidad: 1 }] }, gerente);
    const r = await imputar.ejecutar(ordenId, { items: [{ productoId: bujia, cantidad: 2 }] }, gerente);

    expect(r.items[0]).toMatchObject({ cantidad: 2, cantidadEnOrden: 3 });
    expect(await ds.query(`SELECT cantidad FROM tab_dor WHERE orden_id = $1`, [ordenId])).toEqual([{ cantidad: 3 }]);
    expect(await stockDe(bujia)).toBe(2);
  });

  it('rechaza órdenes que ya no están Recepcionado ni En Proceso (RN-TAL-10)', async () => {
    const ordenId = await crearOrden('IT06-RP');
    await ds.query(`UPDATE tab_os SET estado = 'POR_ENTREGAR' WHERE id = $1`, [ordenId]);

    await expect(
      imputar.ejecutar(ordenId, { items: [{ productoId: bujia, cantidad: 1 }] }, gerente),
    ).rejects.toMatchObject({ codigo: 'ORDEN-NO-ADMITE-REPUESTOS' });
    expect(await stockDe(bujia)).toBe(5);
  });
});

describe('ILA-0006 / CU-TAL-06 contra db_siger', () => {
  const modificar = () => new ModificarRepuestosOrden(uow);

  /** Orden con 3 bujías (stock 5 -> 2) y 1 aceite (stock 2 -> 1). */
  async function ordenConRepuestos(placa: string): Promise<number> {
    const ordenId = await crearOrden(placa);
    await imputar.ejecutar(ordenId, { items: [{ productoId: bujia, cantidad: 3 }, { productoId: aceite, cantidad: 1 }] }, gerente);
    return ordenId;
  }

  const movimientosDeOrden = (ordenId: number) =>
    ds.query(
      `SELECT producto_id, tipo, cantidad, stock_resultante FROM tab_movimiento_producto
        WHERE orden_id = $1 ORDER BY id`,
      [ordenId],
    );

  it('reduce, retira e incrementa en una transacción, conciliando stock, kardex y tab_DOR', async () => {
    const ordenId = await ordenConRepuestos('IT07-RP');
    const r = await modificar().ejecutar(
      ordenId,
      {
        cambios: [
          { productoId: bujia, cantidadPrevia: 3, cantidad: 1 }, // devuelve 2
          { productoId: aceite, cantidadPrevia: 1, cantidad: 2 }, // descuenta 1
        ],
      },
      gerente,
    );

    expect(r).toMatchObject({ codigo: 'LBL-01', total: 122.5 }); // 1 × 18.50 + 2 × 52
    expect(await stockDe(bujia)).toBe(4);
    expect(await stockDe(aceite)).toBe(0);
    expect(await ds.query(`SELECT producto_id, cantidad FROM tab_dor WHERE orden_id = $1 ORDER BY producto_id`, [ordenId])).toEqual([
      { producto_id: bujia, cantidad: 1 },
      { producto_id: aceite, cantidad: 2 },
    ]);
    expect((await movimientosDeOrden(ordenId)).slice(2)).toEqual([
      { producto_id: bujia, tipo: 'ENTRADA', cantidad: 2, stock_resultante: 4 },
      { producto_id: aceite, tipo: 'SALIDA', cantidad: 1, stock_resultante: 0 },
    ]);

    // Retirar la bujía (cantidad 0) borra su renglón y devuelve la unidad
    await modificar().ejecutar(ordenId, { cambios: [{ productoId: bujia, cantidadPrevia: 1, cantidad: 0 }] }, gerente);
    expect(await stockDe(bujia)).toBe(5);
    expect(await ds.query(`SELECT producto_id FROM tab_dor WHERE orden_id = $1`, [ordenId])).toEqual([{ producto_id: aceite }]);
  });

  it('si un incremento no tiene stock, revierte también las devoluciones del mismo guardado', async () => {
    const ordenId = await ordenConRepuestos('IT08-RP');
    await expect(
      modificar().ejecutar(
        ordenId,
        {
          cambios: [
            { productoId: bujia, cantidadPrevia: 3, cantidad: 0 },
            { productoId: aceite, cantidadPrevia: 1, cantidad: 5 },
          ],
        },
        gerente,
      ),
    ).rejects.toMatchObject({ codigo: 'STOCK-INSUFICIENTE' });

    expect(await stockDe(bujia)).toBe(2);
    expect(await stockDe(aceite)).toBe(1);
    expect(await movimientosDeOrden(ordenId)).toHaveLength(2); // solo las salidas de la imputación
    expect(await ds.query(`SELECT cantidad FROM tab_dor WHERE orden_id = $1 ORDER BY producto_id`, [ordenId])).toEqual([
      { cantidad: 3 },
      { cantidad: 1 },
    ]);
  });

  it('pide recargar si la cantidad ya cambió y rechaza órdenes sin repuestos', async () => {
    const ordenId = await ordenConRepuestos('IT09-RP');
    await expect(
      modificar().ejecutar(ordenId, { cambios: [{ productoId: bujia, cantidadPrevia: 2, cantidad: 1 }] }, gerente),
    ).rejects.toMatchObject({ codigo: 'REPUESTOS-MODIFICADOS' });

    const vacia = await crearOrden('IT10-RP');
    await expect(
      modificar().ejecutar(vacia, { cambios: [{ productoId: bujia, cantidadPrevia: 1, cantidad: 2 }] }, gerente),
    ).rejects.toMatchObject({ codigo: 'ORDEN-SIN-REPUESTOS' });
  });
});
