import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { crearFuenteDatos } from './fuenteDatos';
import { ConsultaModelosVendidosTypeORM } from './repositorios/modelosVendidos';

// MOD-09 contra PostgreSQL real; solo se borran las filas cuyos ids crea esta corrida.
let ds: DataSource;
const motos: number[] = [];
const ventas: number[] = [];

beforeAll(async () => {
  ds = crearFuenteDatos();
  await ds.initialize();
});

afterAll(async () => {
  await ds.query(`DELETE FROM tab_venta_moto WHERE id = ANY($1)`, [ventas]);
  await ds.query(`DELETE FROM tab_moto WHERE id = ANY($1)`, [motos]);
  await ds.destroy();
});

async function vender(modelo: string, precio: number, fecha: string) {
  const serie = `ILA65-${Date.now()}-${motos.length}`;
  const [moto] = await ds.query(
    `INSERT INTO tab_moto (marca, modelo, anio, color, numero_motor, numero_chasis)
     VALUES ('Prueba', $1, 2001, 'Rojo', $2, $2) RETURNING id`,
    [modelo, serie],
  );
  motos.push(moto.id);
  const [venta] = await ds.query(
    `INSERT INTO tab_venta_moto (nro_venta, fecha, precio, moto_id, usuario_id)
     VALUES ($1, $2, $3, $4, (SELECT id FROM tab_usuario WHERE usuario = 'gerente')) RETURNING id`,
    [`T65-${motos.length}-${Date.now() % 1e8}`, fecha, precio, moto.id],
  );
  ventas.push(venta.id);
}

describe('MOD-09 Modelos con mayor salida (integración)', () => {
  it('ILA-0065: agrupa por modelo, ordena por unidades y usa la fecha de Lima', async () => {
    await vender('Uno', 9000, '2001-07-10T12:00:00-05:00');
    await vender('Dos', 5000, '2001-07-10T12:00:00-05:00');
    await vender(' dos ', 5500, '2001-07-10T23:30:00-05:00');
    await vender('Fuera', 100, '2001-07-11T00:30:00-05:00');

    const r = await new ConsultaModelosVendidosTypeORM(ds).ranking('2001-07-10', '2001-07-10');
    expect(r.map((m) => [m.modelo.toLowerCase(), m.unidades, m.monto])).toEqual([
      ['dos', 2, 10500],
      ['uno', 1, 9000],
    ]);
  });
});
