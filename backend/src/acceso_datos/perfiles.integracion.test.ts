import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ActualizarPerfil } from '../aplicacion/seguridad/ActualizarPerfil';
import { ConsultarPerfiles } from '../aplicacion/seguridad/ConsultarPerfiles';
import { EliminarPerfil } from '../aplicacion/seguridad/EliminarPerfil';
import { RegistrarPerfil } from '../aplicacion/seguridad/RegistrarPerfil';
import { VerificarSesion } from '../aplicacion/seguridad/VerificarSesion';
import { Modulos, Rol, type UsuarioAutenticado } from '../dominio/seguridad/permisos';
import { crearFuenteDatos } from './fuenteDatos';
import { ConsultaPerfilesTypeORM } from './repositorios/perfiles';
import { RepositorioUsuariosTypeORM } from './repositorios/usuarios';
import { UnidadDeTrabajoTypeORM } from './UnidadDeTrabajoTypeORM';

// MOD-01 perfiles contra PostgreSQL REAL; los perfiles de prueba se llaman «IT ...» y la cuenta de prueba «it.perfil».
let ds: DataSource;
let uow: UnidadDeTrabajoTypeORM;
let gerente: UsuarioAutenticado;

async function limpiar() {
  const perfiles = `SELECT id FROM tab_perfil_permiso WHERE nombre_perfil LIKE 'IT %'`;
  await ds.query(`DELETE FROM tab_usuario WHERE usuario = 'it.perfil'`);
  await ds.query(`DELETE FROM tab_auditoria WHERE entidad = 'Tab_perfil_permiso' AND entidad_id IN (${perfiles})`);
  await ds.query(`DELETE FROM tab_perfil_permiso WHERE nombre_perfil LIKE 'IT %'`);
  await ds.query(
    `SELECT setval(pg_get_serial_sequence('tab_perfil_permiso', 'id'), COALESCE((SELECT MAX(id) FROM tab_perfil_permiso), 0) + 1, false)`,
  );
  await ds.query(
    `SELECT setval(pg_get_serial_sequence('tab_usuario', 'id'), COALESCE((SELECT MAX(id) FROM tab_usuario), 0) + 1, false)`,
  );
}

beforeAll(async () => {
  ds = crearFuenteDatos();
  await ds.initialize();
  const [g] = await ds.query(`SELECT id FROM tab_usuario WHERE usuario = 'gerente'`);
  gerente = { id: Number(g.id), usuario: 'gerente', nombreCompleto: 'Gerente', rol: Rol.GERENTE, modulos: [Modulos.SEGURIDAD] };
  uow = new UnidadDeTrabajoTypeORM(ds);
});

beforeEach(limpiar);

afterAll(async () => {
  await limpiar();
  await ds.destroy();
});

describe('MOD-01 Perfiles de permisos (integración)', () => {
  it('ILA-0031: guarda el perfil con código PRF-NN y sus módulos, y aparece en TBL-26', async () => {
    const r = await new RegistrarPerfil(uow).ejecutar(
      { nombre: 'IT Mecánico jefe', rol: 'MECANICO', descripcion: 'Prueba', modulos: [Modulos.ORDENES_SERVICIO, Modulos.INVENTARIO] },
      gerente,
    );
    expect(r).toMatchObject({ codigo: 'MSG-97', codigoPerfil: `PRF-${String(r.perfilId).padStart(2, '0')}` });

    const consulta = new ConsultarPerfiles(new ConsultaPerfilesTypeORM(ds));
    const fila = (await consulta.listar(gerente)).find((p) => p.id === r.perfilId);
    expect(fila).toMatchObject({ nombre: 'IT Mecánico jefe', rol: Rol.MECANICO, modulos: ['MOD-02', 'MOD-03'] });
    const catalogo = await consulta.modulos(gerente);
    expect(catalogo.filter((m) => m.soloGerente).map((m) => m.codigo)).toEqual(['MOD-01', 'MOD-07', 'MOD-09']);
  });

  it('ILA-0031: MSG-96 sin distinguir mayúsculas y un solo perfil ante dos registros simultáneos', async () => {
    const registrar = new RegistrarPerfil(uow);
    const datos = (nombre: string) => ({ nombre, rol: 'VENDEDOR', modulos: [Modulos.VENTAS] });
    await expect(registrar.ejecutar(datos('vendedor'), gerente)).rejects.toMatchObject({ codigo: 'MSG-96' });

    const resultados = await Promise.allSettled([
      registrar.ejecutar(datos('IT Caja'), gerente),
      registrar.ejecutar(datos('IT CAJA'), gerente),
    ]);
    expect(resultados.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect((resultados.find((x) => x.status === 'rejected') as PromiseRejectedResult).reason).toMatchObject({ codigo: 'MSG-96' });
    const [{ total }] = await ds.query(`SELECT COUNT(*) AS total FROM tab_perfil_permiso WHERE LOWER(nombre_perfil) = 'it caja'`);
    expect(Number(total)).toBe(1);
  });

  it('ILA-0032: busca por coincidencia parcial en el nombre o el rol, ordenado por código', async () => {
    await new RegistrarPerfil(uow).ejecutar({ nombre: 'IT Taller nocturno', rol: 'MECANICO', modulos: [Modulos.ORDENES_SERVICIO] }, gerente);
    const consulta = new ConsultarPerfiles(new ConsultaPerfilesTypeORM(ds));
    const nombres = async (q?: string) => (await consulta.listar(gerente, q)).map((p) => p.nombre);

    const todos = await consulta.listar(gerente);
    expect(todos.map((p) => p.codigo)).toEqual([...todos.map((p) => p.codigo)].sort());
    expect(await nombres('nocturno')).toEqual(['IT Taller nocturno']);
    // El rol se encuentra por su nombre visible (con tilde) y por su código.
    expect(await nombres('mecánico')).toEqual(['Mecánico', 'IT Taller nocturno']);
    expect(await nombres('MECANICO')).toEqual(['Mecánico', 'IT Taller nocturno']);
    // MSG-99 en pantalla: lista vacía; el % se busca como texto.
    expect(await nombres('100%')).toEqual([]);
  });

  it('ILA-0033: actualiza con bloqueo optimista y la sesión abierta toma los módulos nuevos en la siguiente petición', async () => {
    const { perfilId } = await new RegistrarPerfil(uow).ejecutar(
      { nombre: 'IT Taller', rol: 'MECANICO', modulos: [Modulos.ORDENES_SERVICIO, Modulos.INVENTARIO] },
      gerente,
    );
    const [u] = await ds.query(
      `INSERT INTO tab_usuario (usuario, contrasena_hash, nombre_completo, perfil_id) VALUES ('it.perfil', 'x', 'IT', $1) RETURNING id`,
      [perfilId],
    );
    const sesion = { id: Number(u.id), usuario: 'it.perfil', nombreCompleto: 'IT', rol: Rol.MECANICO, modulos: [Modulos.ORDENES_SERVICIO, Modulos.INVENTARIO] };
    const actualizar = new ActualizarPerfil(uow);

    const r = await actualizar.ejecutar(perfilId, { nombre: 'IT Taller jefe', modulos: [Modulos.ORDENES_SERVICIO], version: 1 }, gerente);
    expect(r).toMatchObject({ codigo: 'MSG-100', version: 2 });
    const vigente = await new VerificarSesion(new RepositorioUsuariosTypeORM(ds)).ejecutar(sesion);
    expect(vigente.modulos).toEqual([Modulos.ORDENES_SERVICIO]);

    // Dos Gerentes guardan a la vez desde la misma versión: solo uno guarda.
    const resultados = await Promise.allSettled([
      actualizar.ejecutar(perfilId, { nombre: 'IT Taller A', modulos: [Modulos.INVENTARIO], version: 2 }, gerente),
      actualizar.ejecutar(perfilId, { nombre: 'IT Taller B', modulos: [Modulos.INVENTARIO], version: 2 }, gerente),
    ]);
    expect(resultados.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect((resultados.find((x) => x.status === 'rejected') as PromiseRejectedResult).reason).toMatchObject({ codigo: 'PERFIL-MODIFICADO' });

    // PRF-01 es el único perfil con MOD-01: quitárselo dejaría a nadie con acceso a Seguridad.
    const [g] = await ds.query(`SELECT id, version FROM tab_perfil_permiso WHERE codigo = 'PRF-01'`);
    await expect(
      actualizar.ejecutar(Number(g.id), { nombre: 'Gerente', modulos: [Modulos.ORDENES_SERVICIO], version: g.version }, gerente),
    ).rejects.toMatchObject({ codigo: 'SIN-ACCESO-SEGURIDAD' });
  });

  it('ILA-0034: borra el perfil sin cuentas con sus módulos; con cuentas activas o desactivadas, o PRF-01, no', async () => {
    const registrar = new RegistrarPerfil(uow);
    const eliminar = new EliminarPerfil(uow);
    const { perfilId } = await registrar.ejecutar({ nombre: 'IT Sin uso', rol: 'VENDEDOR', modulos: [Modulos.VENTAS] }, gerente);

    await expect(eliminar.verificar(perfilId, gerente)).resolves.toMatchObject({ nombre: 'IT Sin uso', rol: Rol.VENDEDOR });
    await expect(eliminar.ejecutar(perfilId, gerente)).resolves.toMatchObject({ codigo: 'MSG-102' });
    expect(await ds.query(`SELECT 1 FROM tab_perfil_permiso WHERE id = $1`, [perfilId])).toHaveLength(0);
    expect(await ds.query(`SELECT 1 FROM tab_perfil_modulo WHERE perfil_id = $1`, [perfilId])).toHaveLength(0);

    const { perfilId: enUso } = await registrar.ejecutar({ nombre: 'IT En uso', rol: 'VENDEDOR', modulos: [Modulos.VENTAS] }, gerente);
    await ds.query(`INSERT INTO tab_usuario (usuario, contrasena_hash, nombre_completo, perfil_id) VALUES ('it.perfil', 'x', 'IT', $1)`, [enUso]);
    await expect(eliminar.verificar(enUso, gerente)).rejects.toMatchObject({ codigo: 'MSG-101' });
    await ds.query(`UPDATE tab_usuario SET estado = 'INACTIVA' WHERE usuario = 'it.perfil'`);
    await expect(eliminar.ejecutar(enUso, gerente)).rejects.toMatchObject({ codigo: 'PERFIL-CON-HISTORIAL' });

    const [g] = await ds.query(`SELECT id FROM tab_perfil_permiso WHERE codigo = 'PRF-01'`);
    await expect(eliminar.ejecutar(Number(g.id), gerente)).rejects.toMatchObject({ codigo: 'PERFIL-PROTEGIDO' });
  });

  it('ILA-0031: un error de validación no deja el perfil a medias', async () => {
    await expect(
      new RegistrarPerfil(uow).ejecutar({ nombre: 'IT Ventas', rol: 'VENDEDOR', modulos: [Modulos.VENTAS, Modulos.FINANCIERO] }, gerente),
    ).rejects.toMatchObject({ codigo: 'FINANCIERO-SOLO-GERENTE' });
    const filas = await ds.query(`SELECT 1 FROM tab_perfil_permiso WHERE nombre_perfil = 'IT Ventas'`);
    expect(filas).toHaveLength(0);
  });
});
