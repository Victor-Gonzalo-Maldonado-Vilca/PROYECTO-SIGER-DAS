import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ActualizarProveedor } from '../aplicacion/proveedores/ActualizarProveedor';
import { ConsultarProveedores } from '../aplicacion/proveedores/ConsultarProveedores';
import { EliminarProveedor } from '../aplicacion/proveedores/EliminarProveedor';
import { RegistrarProveedor } from '../aplicacion/proveedores/RegistrarProveedor';
import { Modulos, Rol, type UsuarioAutenticado } from '../dominio/seguridad/permisos';
import { crearFuenteDatos } from './fuenteDatos';
import { ConsultaProveedoresTypeORM } from './repositorios/proveedores';
import { UnidadDeTrabajoTypeORM } from './UnidadDeTrabajoTypeORM';

// MOD-06 contra PostgreSQL real; los proveedores de prueba usan RUC que empiezan con 999.
let ds: DataSource;
let gerente: UsuarioAutenticado;
let uow: UnidadDeTrabajoTypeORM;
let consultar: ConsultarProveedores;
let rubroId: number;

const ruc = (n: number) => `999${String(n).padStart(8, '0')}`;
const proveedor = (n: number) => ({
  nombre: `Proveedor IT ${n}`,
  ruc: ruc(n),
  direccion: 'Av. Parra 120',
  rubroId,
  contacto: 'Ana Quispe',
});

async function limpiar() {
  // La auditoría se borra por RUC o código porque el proveedor eliminado ya no tiene fila.
  await ds.query(
    `DELETE FROM tab_auditoria WHERE entidad = 'Tab_proveedor'
       AND (entidad_id IN (SELECT id FROM tab_proveedor WHERE ruc LIKE '999%') OR detalle->>'ruc' LIKE '999%')`,
  );
  await ds.query(`DELETE FROM tab_proveedor WHERE ruc LIKE '999%'`);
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
    modulos: [Modulos.PROVEEDORES],
  };
  uow = new UnidadDeTrabajoTypeORM(ds);
  consultar = new ConsultarProveedores(new ConsultaProveedoresTypeORM(ds));
  [{ id: rubroId }] = await consultar.rubros(gerente);
});

beforeEach(limpiar);

afterAll(async () => {
  await limpiar();
  await ds.destroy();
});

describe('MOD-06 Proveedores (integración)', () => {
  it('ILA-0023: dos registros simultáneos del mismo RUC -> uno se guarda y el otro recibe MSG-76', async () => {
    const registrar = new RegistrarProveedor(uow);
    const resultados = await Promise.allSettled([
      registrar.ejecutar(proveedor(1), gerente),
      registrar.ejecutar({ ...proveedor(1), nombre: 'Duplicado' }, gerente),
    ]);
    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rechazo = resultados.find((r) => r.status === 'rejected') as PromiseRejectedResult;
    expect(rechazo.reason).toMatchObject({ codigo: 'MSG-76' });
    expect(await consultar.listar(gerente, ruc(1))).toHaveLength(1);
  });

  it('ILA-0024 a ILA-0026: busca, actualiza precios y elimina', async () => {
    const { proveedorId, codigoProveedor } = await new RegistrarProveedor(uow).ejecutar(proveedor(2), gerente);
    expect(codigoProveedor).toBe(`PRV-${String(proveedorId).padStart(4, '0')}`);

    expect(await consultar.listar(gerente, 'proveedor it 2')).toMatchObject([{ id: proveedorId, version: 1 }]);
    expect(await consultar.listar(gerente, '999000000')).toHaveLength(1);
    expect(await consultar.listar(gerente, '%')).toEqual([]);

    const r = await new ActualizarProveedor(uow).ejecutar(
      proveedorId,
      { ...proveedor(2), precioCosto: '10.50', precioVenta: '15.90', version: 1 },
      gerente,
    );
    expect(r).toMatchObject({ codigo: 'MSG-82', version: 2 });
    expect(await consultar.detalle(gerente, proveedorId)).toMatchObject({
      precioCosto: 10.5,
      precioVenta: 15.9,
      version: 2,
    });

    const eliminar = new EliminarProveedor(uow);
    expect(await eliminar.ejecutar(proveedorId, gerente)).toMatchObject({ codigo: 'MSG-84' });
    await expect(consultar.detalle(gerente, proveedorId)).rejects.toMatchObject({ codigo: 'NO-ENCONTRADO' });
  });
});
