import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { RegistrarEmpleado } from '../aplicacion/personal/RegistrarEmpleado';
import { ActualizarCuenta } from '../aplicacion/seguridad/ActualizarCuenta';
import { ConsultarCuentas } from '../aplicacion/seguridad/ConsultarCuentas';
import { DesactivarCuenta } from '../aplicacion/seguridad/DesactivarCuenta';
import { IniciarSesion } from '../aplicacion/seguridad/IniciarSesion';
import { RegistrarCuenta } from '../aplicacion/seguridad/RegistrarCuenta';
import { VerificarSesion } from '../aplicacion/seguridad/VerificarSesion';
import { ServicioHashBcrypt } from '../comunicacion/seguridad/adaptadores';
import { Modulos, Rol, type UsuarioAutenticado } from '../dominio/seguridad/permisos';
import { crearFuenteDatos } from './fuenteDatos';
import { ConsultaCuentasTypeORM } from './repositorios/cuentas';
import { RepositorioUsuariosTypeORM } from './repositorios/usuarios';
import { UnidadDeTrabajoTypeORM } from './UnidadDeTrabajoTypeORM';

// MOD-01 cuentas contra PostgreSQL REAL; empleados de prueba con DNI 99109XXX y usuarios «it.*».
let ds: DataSource;
let gerente: UsuarioAutenticado;
let uow: UnidadDeTrabajoTypeORM;
const hash = new ServicioHashBcrypt();

const empleado = (n: number, rol: Rol) => ({
  nombreCompleto: `Cuenta IT ${n}`,
  dni: `99109${String(n).padStart(3, '0')}`,
  direccion: 'Calle Prueba 123',
  telefono: '959000111',
  cargo: 'Prueba',
  sueldo: 1500,
  rol,
});

async function perfilDe(rol: Rol): Promise<number> {
  const [p] = await ds.query(`SELECT id FROM tab_perfil_permiso WHERE rol_asociado = $1 ORDER BY id LIMIT 1`, [rol]);
  return Number(p.id);
}

async function limpiar() {
  const empleados = `SELECT id FROM tab_empleado WHERE dni LIKE '99109%'`;
  const usuarios = `SELECT id FROM tab_usuario WHERE usuario LIKE 'it.%'`;
  await ds.query(`DELETE FROM tab_auditoria WHERE entidad = 'Tab_usuario' AND entidad_id IN (${usuarios})`);
  await ds.query(`DELETE FROM tab_auditoria WHERE entidad = 'Tab_empleado' AND entidad_id IN (${empleados})`);
  await ds.query(`DELETE FROM tab_sueldo_empleado WHERE empleado_id IN (${empleados})`);
  await ds.query(`DELETE FROM tab_empleado WHERE dni LIKE '99109%'`);
  await ds.query(`DELETE FROM tab_usuario WHERE usuario LIKE 'it.%'`);
  for (const tabla of ['tab_empleado', 'tab_usuario', 'tab_sueldo_empleado']) {
    await ds.query(
      `SELECT setval(pg_get_serial_sequence('${tabla}', 'id'), COALESCE((SELECT MAX(id) FROM ${tabla}), 0) + 1, false)`,
    );
  }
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
    modulos: [Modulos.SEGURIDAD, Modulos.PERSONAL],
  };
  uow = new UnidadDeTrabajoTypeORM(ds);
});

beforeEach(limpiar);

afterAll(async () => {
  await limpiar();
  await ds.destroy();
});

describe('MOD-01 Cuentas de usuario (integración)', () => {
  it('ILA-0067: la cuenta nueva queda vinculada al empleado, cifrada y lista para iniciar sesión con su perfil', async () => {
    const { empleadoId } = await new RegistrarEmpleado(uow).ejecutar(empleado(1, Rol.MECANICO), gerente);
    const perfilId = await perfilDe(Rol.MECANICO);
    const r = await new RegistrarCuenta(uow, hash).ejecutar(
      { empleadoId, usuario: 'it.mecanico', contrasena: 'Taller2026!', confirmacion: 'Taller2026!', perfilId },
      gerente,
    );
    expect(r.codigo).toBe('MSG-155');

    const [u] = await ds.query(`SELECT estado, contrasena_hash, nombre_completo FROM tab_usuario WHERE id = $1`, [r.usuarioId]);
    expect(u).toMatchObject({ estado: 'ACTIVA', nombre_completo: 'Cuenta IT 1' });
    expect(u.contrasena_hash).toMatch(/^\$2[aby]\$10\$/);
    const [e] = await ds.query(`SELECT usuario_id FROM tab_empleado WHERE id = $1`, [empleadoId]);
    expect(Number(e.usuario_id)).toBe(r.usuarioId);

    // CU-SEG-03 criterio de aceptación: puede iniciar sesión de inmediato con los módulos de su perfil.
    const tokens = { emitir: () => 'token' };
    const sesion = await new IniciarSesion(new RepositorioUsuariosTypeORM(ds), hash, tokens).ejecutar('it.mecanico', 'Taller2026!');
    expect(sesion.usuario).toMatchObject({ rol: Rol.MECANICO });
    expect(sesion.usuario.modulos).toContain(Modulos.ORDENES_SERVICIO);

    const consulta = new ConsultarCuentas(new ConsultaCuentasTypeORM(ds));
    const filas = await consulta.listar(gerente, 'it.mec');
    expect(filas).toEqual([expect.objectContaining({ usuario: 'it.mecanico', estado: 'ACTIVA', codigoEmpleado: expect.any(String) })]);
    // ILA-0068: LBL-40 muestra el último acceso, que el inicio de sesión de arriba acaba de registrar.
    const segundos = (Date.now() - Date.parse(filas[0].ultimoIngreso ?? '')) / 1000;
    expect(segundos).toBeGreaterThanOrEqual(-5);
    expect(segundos).toBeLessThan(60);
    expect(await consulta.listar(gerente, 'zzz-no-existe')).toEqual([]);
    expect(JSON.stringify(filas)).not.toContain('$2');
    expect((await consulta.opciones(gerente)).empleados.some((x) => x.id === empleadoId)).toBe(false);
  });

  it('ILA-0069: cambia perfil y contraseña con bloqueo optimista; nunca deja el sistema sin Gerente activo', async () => {
    const { empleadoId } = await new RegistrarEmpleado(uow).ejecutar(empleado(3, Rol.MECANICO), gerente);
    const perfilId = await perfilDe(Rol.MECANICO);
    const { usuarioId } = await new RegistrarCuenta(uow, hash).ejecutar(
      { empleadoId, usuario: 'it.editar', contrasena: 'Taller2026!', confirmacion: 'Taller2026!', perfilId },
      gerente,
    );
    const actualizar = new ActualizarCuenta(uow, hash);
    const tokens = { emitir: () => 'token' };
    const sesion = new IniciarSesion(new RepositorioUsuariosTypeORM(ds), hash, tokens);

    const r = await actualizar.ejecutar(
      usuarioId,
      { perfilId, contrasena: 'Nueva2026!', confirmacion: 'Nueva2026!', version: 1 },
      gerente,
    );
    expect(r).toMatchObject({ codigo: 'MSG-159', version: 2 });
    await expect(sesion.ejecutar('it.editar', 'Nueva2026!')).resolves.toBeDefined();
    await expect(sesion.ejecutar('it.editar', 'Taller2026!')).rejects.toBeDefined();

    // Dos Gerentes editan a la vez desde la misma versión: solo uno guarda.
    const resultados = await Promise.allSettled([
      actualizar.ejecutar(usuarioId, { perfilId, version: 2 }, gerente),
      actualizar.ejecutar(usuarioId, { perfilId, version: 2 }, gerente),
    ]);
    expect(resultados.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect((resultados.find((x) => x.status === 'rejected') as PromiseRejectedResult).reason).toMatchObject({
      codigo: 'CUENTA-MODIFICADA',
    });

    // RN-SEG-10: la cuenta «gerente» de prueba es la única activa con ese perfil.
    const [g] = await ds.query(`SELECT version FROM tab_usuario WHERE id = $1`, [gerente.id]);
    await expect(
      actualizar.ejecutar(gerente.id, { perfilId: await perfilDe(Rol.VENDEDOR), version: g.version }, gerente),
    ).rejects.toMatchObject({ codigo: 'ULTIMO-GERENTE' });
  });

  it('ILA-0067: MSG-154 con un usuario existente y una sola cuenta ante dos registros simultáneos del mismo empleado', async () => {
    const { empleadoId } = await new RegistrarEmpleado(uow).ejecutar(empleado(2, Rol.VENDEDOR), gerente);
    const perfilId = await perfilDe(Rol.VENDEDOR);
    const datos = (usuario: string) => ({ empleadoId, usuario, contrasena: 'Ventas2026!', confirmacion: 'Ventas2026!', perfilId });
    const registrar = new RegistrarCuenta(uow, hash);

    await expect(registrar.ejecutar(datos('Gerente'), gerente)).rejects.toMatchObject({ codigo: 'MSG-154' });

    const resultados = await Promise.allSettled([
      registrar.ejecutar(datos('it.vendedor1'), gerente),
      registrar.ejecutar(datos('it.vendedor2'), gerente),
    ]);
    expect(resultados.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    const rechazo = resultados.find((x) => x.status === 'rejected') as PromiseRejectedResult;
    expect(rechazo.reason).toMatchObject({ codigo: 'EMPLEADO-CON-CUENTA' });
    const [{ total }] = await ds.query(`SELECT COUNT(*) AS total FROM tab_usuario WHERE usuario LIKE 'it.vendedor%'`);
    expect(Number(total)).toBe(1);
  });

  it('ILA-0070: desactiva sin borrar, asienta la fecha, impide el login y revoca la sesión abierta', async () => {
    const { empleadoId } = await new RegistrarEmpleado(uow).ejecutar(empleado(4, Rol.GERENTE), gerente);
    const { usuarioId } = await new RegistrarCuenta(uow, hash).ejecutar(
      { empleadoId, usuario: 'it.baja', contrasena: 'Gerente2026!', confirmacion: 'Gerente2026!', perfilId: await perfilDe(Rol.GERENTE) },
      gerente,
    );
    const usuarios = new RepositorioUsuariosTypeORM(ds);
    const sesion = new IniciarSesion(usuarios, hash, { emitir: () => 'token' });
    const verificar = new VerificarSesion(usuarios);
    const desactivar = new DesactivarCuenta(uow);
    const sesionAbierta = { id: usuarioId, usuario: 'it.baja', nombreCompleto: 'Cuenta IT 4', rol: Rol.GERENTE, modulos: [] };
    await expect(verificar.ejecutar(sesionAbierta)).resolves.toMatchObject({ rol: Rol.GERENTE });

    // Dos Gerentes confirman a la vez: una sola baja, la otra ve la cuenta ya inactiva (MSG-160).
    const resultados = await Promise.allSettled([desactivar.ejecutar(usuarioId, gerente), desactivar.ejecutar(usuarioId, gerente)]);
    expect(resultados.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect((resultados.find((x) => x.status === 'rejected') as PromiseRejectedResult).reason).toMatchObject({ codigo: 'MSG-160' });

    const [fila] = await new ConsultarCuentas(new ConsultaCuentasTypeORM(ds)).listar(gerente, 'it.baja');
    expect(fila).toMatchObject({ id: usuarioId, estado: 'INACTIVA', version: 2 });
    expect(fila.fechaDesactivacion).not.toBeNull();
    const [vinculo] = await ds.query(`SELECT usuario_id FROM tab_empleado WHERE id = $1`, [empleadoId]);
    expect(Number(vinculo.usuario_id)).toBe(usuarioId);

    await expect(sesion.ejecutar('it.baja', 'Gerente2026!')).rejects.toThrow('La cuenta está desactivada.');
    await expect(verificar.ejecutar(sesionAbierta)).rejects.toThrow('Sesión no válida o expirada.');
    await expect(desactivar.ejecutar(gerente.id, gerente)).rejects.toMatchObject({ codigo: 'MSG-160' });
  });
});
