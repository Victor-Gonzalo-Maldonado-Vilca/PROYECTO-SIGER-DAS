import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { crearFuenteDatos } from './fuenteDatos';
import { ConsultaProductosVendidosTypeORM } from './repositorios/productosVendidos';

// MOD-09 contra PostgreSQL real; solo se borran las filas cuyos ids crea esta corrida.
let ds: DataSource;
const categorias: number[] = [];
const productos: number[] = [];
const ventas: number[] = [];
let cliente: number;
const marca = `T64-${Date.now() % 1e8}`;

async function id(sql: string, parametros: unknown[]): Promise<number> {
  const [fila] = await ds.query(sql, parametros);
  return fila.id;
}

async function categoria(nombre: string) {
  const nueva = await id(`INSERT INTO tab_categoria (nombre, tipo) VALUES ($1, 'MOTOS') RETURNING id`, [`${marca}-${nombre}`]);
  categorias.push(nueva);
  return nueva;
}

async function producto(nombre: string, categoriaId: number) {
  const nuevo = await id(`INSERT INTO tab_producto (nombre, categoria_id) VALUES ($1, $2) RETURNING id`, [nombre, categoriaId]);
  productos.push(nuevo);
  return nuevo;
}

async function vender(fecha: string, lineas: Array<[number, number, number]>) {
  const total = lineas.reduce((s, [, cantidad, precio]) => s + cantidad * precio, 0);
  const venta = await id(
    `INSERT INTO tab_venta_repuesto (fecha, total, cliente_id, usuario_id)
     VALUES ($1, $2, $3, (SELECT id FROM tab_usuario WHERE usuario = 'gerente')) RETURNING id`,
    [fecha, total, cliente],
  );
  ventas.push(venta);
  for (const [productoId, cantidad, precio] of lineas) {
    await ds.query(
      `INSERT INTO tab_detalle_venta_repuesto (venta_id, producto_id, descripcion, cantidad, precio_unit, subtotal)
       VALUES ($1, $2, 'Prueba', $3, $4, $5)`,
      [venta, productoId, cantidad, precio, cantidad * precio],
    );
  }
}

beforeAll(async () => {
  ds = crearFuenteDatos();
  await ds.initialize();
  cliente = await id(
    `INSERT INTO tab_cliente (tipo_documento, numero_documento, nombre_razon_social) VALUES ('RUC', $1, 'Prueba 64') RETURNING id`,
    [String(Date.now()).slice(-11).padStart(11, '9')],
  );
});

afterAll(async () => {
  // Cada borrado se intenta aunque otro falle (p. ej. si falta una tabla).
  const borrados = [
    ['tab_venta_repuesto', ventas],
    ['tab_producto', productos],
    ['tab_categoria', categorias],
    ['tab_cliente', [cliente]],
  ] as const;
  const fallos: unknown[] = [];
  for (const [tabla, ids] of borrados) {
    await ds.query(`DELETE FROM ${tabla} WHERE id = ANY($1)`, [ids]).catch((error) => fallos.push(error));
  }
  await ds.destroy();
  if (fallos.length > 0) throw fallos[0];
});

describe('MOD-09 Productos más vendidos (integración)', () => {
  it('ILA-0064: suma por producto, ordena por cantidad, usa la fecha de Lima y filtra por categoría', async () => {
    const motor = await categoria('Motor');
    const frenos = await categoria('Frenos');
    const bujia = await producto(`${marca} Bujía`, motor);
    const pastilla = await producto(`${marca} Pastilla`, frenos);
    await vender('2001-09-10T12:00:00-05:00', [[bujia, 2, 15], [pastilla, 3, 20]]);
    await vender('2001-09-10T23:30:00-05:00', [[bujia, 4, 10]]);
    await vender('2001-09-11T00:30:00-05:00', [[pastilla, 50, 20]]);
    const consulta = new ConsultaProductosVendidosTypeORM(ds);

    const todos = await consulta.ranking('2001-09-10', '2001-09-10');
    expect(todos.map((p) => [p.nombre, p.categoria, p.cantidad, p.monto])).toEqual([
      [`${marca} Bujía`, `${marca}-Motor`, 6, 70],
      [`${marca} Pastilla`, `${marca}-Frenos`, 3, 60],
    ]);
    expect(todos[0].codigo).toMatch(/^PRD-\d{5}$/);

    const soloFrenos = await consulta.ranking('2001-09-10', '2001-09-10', frenos);
    expect(soloFrenos.map((p) => p.nombre)).toEqual([`${marca} Pastilla`]);
    expect(await consulta.ranking('2001-09-12', '2001-09-12')).toEqual([]);
    expect(await consulta.categorias()).toContainEqual({ id: motor, nombre: `${marca}-Motor` });
  });
});
