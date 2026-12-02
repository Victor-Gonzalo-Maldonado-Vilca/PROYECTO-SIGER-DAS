import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ConsultarInventario } from '../aplicacion/inventario/ConsultarInventario';
import { GestionarAlertasStock } from '../aplicacion/inventario/GestionarAlertasStock';
import { GestionarCategorias } from '../aplicacion/inventario/GestionarCategorias';
import { RegistrarMovimientos } from '../aplicacion/inventario/RegistrarMovimientos';
import { Modulos, Rol, type UsuarioAutenticado } from '../dominio/seguridad/permisos';
import { crearFuenteDatos } from './fuenteDatos';
import { ConsultaInventarioTypeORM } from './repositorios/inventario';
import { UnidadDeTrabajoTypeORM } from './UnidadDeTrabajoTypeORM';

/**
 * MOD-03 contra PostgreSQL REAL (pnpm test:integracion).
 * Las categorías de prueba empiezan con «IT » y los códigos de barras con «IT-».
 */
let ds: DataSource;
let uow: UnidadDeTrabajoTypeORM;
let gerente: UsuarioAutenticado;
let mecanicoId: number;

async function limpiar() {
  const productos = `SELECT id FROM tab_producto WHERE categoria_id IN (SELECT id FROM tab_categoria WHERE nombre LIKE 'IT %')`;
  await ds.query(
    `DELETE FROM tab_auditoria WHERE entidad = 'Tab_movimiento_producto'
       AND entidad_id IN (SELECT id FROM tab_movimiento_producto WHERE producto_id IN (${productos}))`,
  );
  await ds.query(`DELETE FROM tab_alerta_stock WHERE producto_id IN (${productos})`);
  await ds.query(`DELETE FROM tab_movimiento_producto WHERE producto_id IN (${productos})`);
  await ds.query(`DELETE FROM tab_umbral_stock WHERE producto_id IN (${productos})`);
  await ds.query(`DELETE FROM tab_producto WHERE id IN (${productos})`);
  await ds.query(
    `DELETE FROM tab_auditoria WHERE entidad = 'Tab_categoria'
       AND entidad_id IN (SELECT id FROM tab_categoria WHERE nombre LIKE 'IT %')`,
  );
  await ds.query(`DELETE FROM tab_categoria WHERE nombre LIKE 'IT %'`);
}

beforeAll(async () => {
  ds = crearFuenteDatos();
  await ds.initialize();
  uow = new UnidadDeTrabajoTypeORM(ds);
  const [g] = await ds.query(`SELECT id FROM tab_usuario WHERE usuario = 'gerente'`);
  const [m] = await ds.query(`SELECT id FROM tab_usuario WHERE usuario = 'mecanico'`);
  mecanicoId = Number(m.id);
  gerente = { id: Number(g.id), usuario: 'gerente', nombreCompleto: 'Gerente', rol: Rol.GERENTE, modulos: [Modulos.INVENTARIO] };
});

beforeEach(limpiar);

afterAll(async () => {
  await limpiar();
  await ds.destroy();
});

async function crearProducto(stock: number, umbral = '') {
  const { categoriaId } = await new GestionarCategorias(uow).registrar(
    { nombre: 'IT Frenos', tipo: 'REPUESTOS', subcategoria: 'REPUESTO' },
    gerente,
  );
  const r = await new RegistrarMovimientos(uow).entrada(
    { esNuevo: true, nombre: 'IT Pastillas', categoriaId, codigoBarras: 'IT-0001', stockMinimo: umbral, cantidad: String(stock) },
    gerente,
  );
  return { categoriaId, productoId: r.productoId };
}

describe('MOD-03 Inventario (integración)', () => {
  it('RNF-0008: 5 salidas simultáneas de 3 u. con stock 10 -> solo 3 pasan y el stock nunca es negativo', async () => {
    const { productoId } = await crearProducto(10);
    const salidas = new RegistrarMovimientos(uow);
    const resultados = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        salidas.salida({ productoId, destinoTipo: 'MECANICO', destinoId: mecanicoId, cantidad: '3' }, gerente),
      ),
    );
    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(3);
    for (const r of resultados.filter((x) => x.status === 'rejected') as PromiseRejectedResult[]) {
      expect(r.reason).toMatchObject({ codigo: 'MSG-168' });
    }
    const [p] = await ds.query(`SELECT stock_actual FROM tab_producto WHERE id = $1`, [productoId]);
    expect(Number(p.stock_actual)).toBe(1);

    // RN-INV-05: cada cambio de stock tiene su movimiento; el kardex cuadra con el saldo.
    const { movimientos, producto } = await new ConsultarInventario(new ConsultaInventarioTypeORM(ds)).kardex(gerente, productoId);
    expect(movimientos).toHaveLength(4); // 1 entrada + 3 salidas
    expect(movimientos[0].stockResultante).toBe(producto.stockActual);
  });

  it('RN-INV-05: el kardex sigue el orden en que cambió el stock, no el de inicio de cada transacción', async () => {
    const { productoId } = await crearProducto(10);
    const salida = { productoId, destinoTipo: 'MECANICO', destinoId: mecanicoId, cantidad: '3' };
    // La transacción externa empieza primero (NOW() más antiguo) pero mueve el stock después.
    await uow.ejecutar(async (r) => {
      await new RegistrarMovimientos(uow).salida(salida, gerente);
      const producto = await r.inventario.bloquearProducto(productoId);
      await r.inventario.fijarStock(productoId, producto!.stockActual - 2);
      await r.inventario.registrarMovimiento({
        productoId,
        tipo: 'SALIDA',
        cantidad: 2,
        stockResultante: producto!.stockActual - 2,
        destino: { tipo: 'MECANICO', id: mecanicoId, nombre: 'IT Mecánico' },
        observacion: null,
        usuarioId: gerente.id,
      });
    });

    const { movimientos } = await new ConsultarInventario(new ConsultaInventarioTypeORM(ds)).kardex(gerente, productoId);
    expect(movimientos.map((m) => m.stockResultante)).toEqual([5, 7, 10]);
  });

  it('ILA-0050 / ILA-0052: salidas simultáneas dejan una sola alerta activa y la entrada la resuelve', async () => {
    const { productoId } = await crearProducto(10, '5');
    const salidas = new RegistrarMovimientos(uow);
    await Promise.all(
      Array.from({ length: 3 }, () =>
        salidas.salida({ productoId, destinoTipo: 'MECANICO', destinoId: mecanicoId, cantidad: '2' }, gerente),
      ),
    );
    const activas = await ds.query(`SELECT 1 FROM tab_alerta_stock WHERE producto_id = $1 AND estado = 'ACTIVA'`, [productoId]);
    expect(activas).toHaveLength(1);

    const r = await salidas.entrada({ productoId, cantidad: '10' }, gerente);
    expect(r.notificacion?.codigo).toBe('MSG-174');
    const [a] = await ds.query(`SELECT estado, fecha_resolucion FROM tab_alerta_stock WHERE producto_id = $1`, [productoId]);
    expect(a.estado).toBe('RESUELTA');
    expect(a.fecha_resolucion).not.toBeNull();
  });

  it('ILA-0049: configurar el umbral hace INSERT y luego UPDATE', async () => {
    const { productoId } = await crearProducto(20);
    const caso = new GestionarAlertasStock(uow, new ConsultaInventarioTypeORM(ds));
    await caso.configurar({ productoId, umbral: 4 }, gerente);
    await caso.configurar({ productoId, umbral: 6 }, gerente);
    const filas = await ds.query(`SELECT umbral FROM tab_umbral_stock WHERE producto_id = $1`, [productoId]);
    expect(filas.map((f: { umbral: number }) => Number(f.umbral))).toEqual([6]);
  });

  it('CU-INV-04: si el código de barras está repetido, no queda ni el producto ni su movimiento (rollback)', async () => {
    const { categoriaId } = await crearProducto(5, '2');
    await expect(
      new RegistrarMovimientos(uow).entrada(
        { esNuevo: true, nombre: 'IT Otro', categoriaId, codigoBarras: 'IT-0001', cantidad: '3' },
        gerente,
      ),
    ).rejects.toMatchObject({ codigo: 'CODIGO-DUPLICADO' });
    const [n] = await ds.query(`SELECT COUNT(*) AS n FROM tab_producto WHERE nombre = 'IT Otro'`);
    expect(Number(n.n)).toBe(0);
  });

  it('CU-INV-03: no se elimina una categoría con productos; una vacía sí', async () => {
    const { categoriaId } = await crearProducto(1);
    const gestor = new GestionarCategorias(uow);
    await expect(gestor.eliminar(categoriaId, gerente)).rejects.toMatchObject({ codigo: 'CATEGORIA-CON-PRODUCTOS' });
    const vacia = await gestor.registrar({ nombre: 'IT Lavado', tipo: 'SERVICIOS_TALLER' }, gerente);
    await gestor.eliminar(vacia.categoriaId, gerente);
    const [n] = await ds.query(`SELECT COUNT(*) AS n FROM tab_categoria WHERE id = $1`, [vacia.categoriaId]);
    expect(Number(n.n)).toBe(0);
  });
});
