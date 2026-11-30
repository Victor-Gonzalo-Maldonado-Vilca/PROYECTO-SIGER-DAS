import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ActualizarEmpleado } from '../aplicacion/personal/ActualizarEmpleado';
import { ConsultarEmpleados } from '../aplicacion/personal/ConsultarEmpleados';
import { EliminarEmpleado } from '../aplicacion/personal/EliminarEmpleado';
import { ConsultarSueldos } from '../aplicacion/personal/ConsultarSueldos';
import { RegistrarSueldo } from '../aplicacion/personal/RegistrarSueldo';
import { ActualizarSueldo } from '../aplicacion/personal/ActualizarSueldo';
import { EliminarSueldo } from '../aplicacion/personal/EliminarSueldo';
import { ConsultarPagosSueldo } from '../aplicacion/personal/ConsultarPagosSueldo';
import { RegistrarPagoSueldo } from '../aplicacion/personal/RegistrarPagoSueldo';
import { ConsultaPagosSueldoTypeORM, ConsultaSueldosTypeORM } from './repositorios/sueldos';
import { RegistrarEmpleado } from '../aplicacion/personal/RegistrarEmpleado';
import { Modulos, Rol, type UsuarioAutenticado } from '../dominio/seguridad/permisos';
import { crearFuenteDatos } from './fuenteDatos';
import { ConsultaPersonalTypeORM } from './repositorios/personal';
import { UnidadDeTrabajoTypeORM } from './UnidadDeTrabajoTypeORM';

// MOD-07 contra PostgreSQL REAL (pnpm test:integracion); los DNI de prueba empiezan con 991.
let ds: DataSource;
let gerente: UsuarioAutenticado;
let uow: UnidadDeTrabajoTypeORM;

const dni = (n: number) => `991${String(n).padStart(5, '0')}`;
const empleado = (n: number) => ({
  nombreCompleto: `Empleado IT ${n}`,
  dni: dni(n),
  direccion: 'Calle Prueba 123',
  telefono: '959000111',
  cargo: 'Mecánico de Taller',
  sueldo: 1800,
  rol: 'MECANICO',
});

async function limpiar() {
  const ids = `SELECT id FROM tab_empleado WHERE dni LIKE '991%'`;
  await ds.query(`DELETE FROM tab_auditoria WHERE entidad = 'Tab_empleado' AND entidad_id IN (${ids})`);
  const pagos = `SELECT id FROM tab_pago_sueldo WHERE empleado_id IN (${ids})`;
  const sueldos = `SELECT id FROM tab_sueldo_empleado WHERE empleado_id IN (${ids})`;
  await ds.query(`DELETE FROM tab_auditoria WHERE entidad = 'Tab_pago_sueldo' AND entidad_id IN (${pagos})`);
  await ds.query(`DELETE FROM tab_auditoria WHERE entidad = 'Tab_sueldo_empleado' AND entidad_id IN (${sueldos})`);
  await ds.query(`DELETE FROM tab_pago_sueldo WHERE empleado_id IN (${ids})`);
  await ds.query(`DELETE FROM tab_sueldo_empleado WHERE empleado_id IN (${ids})`);
  await ds.query(`DELETE FROM tab_empleado WHERE dni LIKE '991%'`);
  // El código EMP-XXXX sale del id: se devuelve la secuencia para no dejar huecos.
  await ds.query(
    `SELECT setval(pg_get_serial_sequence('tab_empleado', 'id'), COALESCE((SELECT MAX(id) FROM tab_empleado), 0) + 1, false)`,
  );
}

beforeAll(async () => {
  ds = crearFuenteDatos();
  await ds.initialize();
  const [g] = await ds.query(`SELECT id FROM tab_usuario WHERE usuario = 'gerente'`);
  gerente = { id: Number(g.id), usuario: 'gerente', nombreCompleto: 'Gerente', rol: Rol.GERENTE, modulos: [Modulos.PERSONAL] };
  uow = new UnidadDeTrabajoTypeORM(ds);
});

beforeEach(limpiar);

afterAll(async () => {
  await limpiar();
  await ds.destroy();
});

describe('MOD-07 Personal (integración)', () => {
  it('ILA-0027: guarda el empleado con código EMP-XXXX y su sueldo vigente', async () => {
    const r = await new RegistrarEmpleado(uow).ejecutar(empleado(1), gerente);
    expect(r.codigoEmpleado).toMatch(/^EMP-\d{4,}$/);
    const [s] = await ds.query(
      `SELECT monto, vigente, fecha_vigencia = (NOW() AT TIME ZONE 'America/Lima')::DATE AS hoy_en_peru
         FROM tab_sueldo_empleado WHERE empleado_id = $1`,
      [r.empleadoId],
    );
    expect(Number(s.monto)).toBe(1800);
    expect(s.vigente).toBe(true);
    expect(s.hoy_en_peru).toBe(true);
    const lista = await new ConsultarEmpleados(new ConsultaPersonalTypeORM(ds)).listar(gerente);
    expect(lista.find((e) => e.id === r.empleadoId)).toMatchObject({ dni: dni(1), rol: 'MECANICO' });
  });

  it('ILA-0027: dos registros simultáneos del mismo DNI -> uno se guarda y el otro recibe MSG-88', async () => {
    const registrar = new RegistrarEmpleado(uow);
    const resultados = await Promise.allSettled([
      registrar.ejecutar(empleado(2), gerente),
      registrar.ejecutar({ ...empleado(2), nombreCompleto: 'Otro IT' }, gerente),
    ]);
    expect(resultados.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    const rechazo = resultados.find((x) => x.status === 'rejected') as PromiseRejectedResult;
    expect(rechazo.reason).toMatchObject({ codigo: 'MSG-88' });
    const [{ n }] = await ds.query(`SELECT COUNT(*) AS n FROM tab_empleado WHERE dni = $1`, [dni(2)]);
    expect(Number(n)).toBe(1);
  });

  it('ILA-0028: busca por coincidencia parcial en nombre, DNI o cargo y muestra el detalle con sueldo', async () => {
    const registrar = new RegistrarEmpleado(uow);
    const a = await registrar.ejecutar(empleado(4), gerente);
    await registrar.ejecutar({ ...empleado(5), nombreCompleto: 'Rosa IT Vendedora', cargo: 'Vendedor de Piso', rol: 'VENDEDOR' }, gerente);
    const consultar = new ConsultarEmpleados(new ConsultaPersonalTypeORM(ds));

    const porCargo = await consultar.listar(gerente, 'vendedor de');
    expect(porCargo.map((e) => e.dni)).toEqual([dni(5)]);
    const porDni = await consultar.listar(gerente, dni(4).slice(2));
    expect(porDni.map((e) => e.dni)).toEqual([dni(4)]);
    // Un % escrito por el usuario no actúa como comodín.
    expect(await consultar.listar(gerente, 'IT%Vendedora')).toEqual([]);

    const detalle = await consultar.detalle(gerente, a.empleadoId);
    expect(detalle).toMatchObject({ dni: dni(4), direccion: 'Calle Prueba 123', telefono: '959000111', sueldo: 1800 });
  });

  it('ILA-0029: actualiza datos y sueldo vigente; dos ediciones con la misma versión -> una gana', async () => {
    const { empleadoId } = await new RegistrarEmpleado(uow).ejecutar(empleado(6), gerente);
    const actualizar = new ActualizarEmpleado(uow);
    const cambio = (cargo: string, sueldo: number) => ({ direccion: 'Calle Nueva 9', telefono: '958000222', cargo, sueldo, version: 1 });

    const resultados = await Promise.allSettled([
      actualizar.ejecutar(empleadoId, cambio('Jefe de Taller', 2100), gerente),
      actualizar.ejecutar(empleadoId, cambio('Ayudante', 1200), gerente),
    ]);
    expect(resultados.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    const rechazo = resultados.find((x) => x.status === 'rejected') as PromiseRejectedResult;
    expect(rechazo.reason).toMatchObject({ codigo: 'EMPLEADO-MODIFICADO' });

    const detalle = await new ConsultarEmpleados(new ConsultaPersonalTypeORM(ds)).detalle(gerente, empleadoId);
    const ganador = detalle.cargo === 'Jefe de Taller' ? 2100 : 1200;
    expect(detalle).toMatchObject({ direccion: 'Calle Nueva 9', version: 2, sueldo: ganador, dni: dni(6) });
    // Sigue habiendo un solo sueldo, el vigente, con el monto nuevo.
    const sueldos = await ds.query(`SELECT monto FROM tab_sueldo_empleado WHERE empleado_id = $1`, [empleadoId]);
    expect(sueldos.map((s: { monto: string }) => Number(s.monto))).toEqual([ganador]);
  });

  it('ILA-0030: elimina al empleado con su sueldo; si su cuenta registró operaciones, no lo elimina', async () => {
    const registrar = new RegistrarEmpleado(uow);
    const eliminar = new EliminarEmpleado(uow);
    const libre = await registrar.ejecutar(empleado(7), gerente);
    const conCuenta = await registrar.ejecutar(empleado(8), gerente);

    const r = await eliminar.ejecutar(libre.empleadoId, gerente);
    expect(r.codigo).toBe('MSG-93');
    const [{ n }] = await ds.query(
      `SELECT (SELECT COUNT(*) FROM tab_empleado WHERE id = $1) + (SELECT COUNT(*) FROM tab_sueldo_empleado WHERE empleado_id = $1) AS n`,
      [libre.empleadoId],
    );
    expect(Number(n)).toBe(0);

    // El gerente de prueba ya registró operaciones (datos demo): se vincula su cuenta al empleado.
    await ds.query(`UPDATE tab_empleado SET usuario_id = $2 WHERE id = $1`, [conCuenta.empleadoId, gerente.id]);
    await expect(eliminar.ejecutar(conCuenta.empleadoId, gerente)).rejects.toMatchObject({ codigo: 'EMPLEADO-CON-REFERENCIAS' });
    const [{ existe }] = await ds.query(`SELECT COUNT(*) AS existe FROM tab_empleado WHERE id = $1`, [conCuenta.empleadoId]);
    expect(Number(existe)).toBe(1);
  });

  it('ILA-0044: tras quitar el sueldo, dos registros simultáneos -> uno se guarda y el otro recibe MSG-124', async () => {
    const { empleadoId } = await new RegistrarEmpleado(uow).ejecutar(empleado(9), gerente);
    await ds.query(`DELETE FROM tab_sueldo_empleado WHERE empleado_id = $1`, [empleadoId]);
    const registrar = new RegistrarSueldo(uow);
    const resultados = await Promise.allSettled([
      registrar.ejecutar({ empleadoId, monto: 2000, fechaVigencia: '2026-12-01' }, gerente),
      registrar.ejecutar({ empleadoId, monto: 2500, fechaVigencia: '2026-12-15' }, gerente),
    ]);
    expect(resultados.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    const rechazo = resultados.find((x) => x.status === 'rejected') as PromiseRejectedResult;
    expect(rechazo.reason).toMatchObject({ codigo: 'MSG-124' });

    const consultar = new ConsultarSueldos(new ConsultaSueldosTypeORM(ds));
    const fila = (await consultar.listar(gerente)).find((s) => s.empleadoId === empleadoId);
    expect(fila?.fechaVigencia).toMatch(/^2026-12-(01|15)$/);
    const opcion = (await consultar.empleados(gerente)).find((e) => e.id === empleadoId);
    expect(opcion?.tieneSueldoVigente).toBe(true);
  });

  it('ILA-0048: el pago queda ligado al sueldo vigente, aparece en TBL-34 e impide eliminar al empleado', async () => {
    const { empleadoId } = await new RegistrarEmpleado(uow).ejecutar(empleado(10), gerente);
    const r = await new RegistrarPagoSueldo(uow).ejecutar({ empleadoId, monto: 900, fechaPago: '2026-11-15' }, gerente);
    expect(r.codigo).toBe('MSG-132');

    const [pago] = await ds.query(
      `SELECT p.monto, p.fecha_pago::text AS fecha, p.sueldo_empleado_id = s.id AS ligado
         FROM tab_pago_sueldo p JOIN tab_sueldo_empleado s ON s.empleado_id = p.empleado_id AND s.vigente
        WHERE p.id = $1`,
      [r.pagoId],
    );
    expect(pago).toMatchObject({ fecha: '2026-11-15', ligado: true });
    expect(Number(pago.monto)).toBe(900);

    const consulta = new ConsultarPagosSueldo(new ConsultaPagosSueldoTypeORM(ds));
    expect((await consulta.listar(gerente)).some((p) => p.id === r.pagoId)).toBe(true);
    expect((await consulta.empleadosConSueldo(gerente)).find((e) => e.id === empleadoId)?.sueldo).toBe(1800);

    await expect(new EliminarEmpleado(uow).ejecutar(empleadoId, gerente)).rejects.toMatchObject({
      codigo: 'EMPLEADO-CON-REFERENCIAS',
    });
    // Si se borra el sueldo (ILA-0047), el pago se conserva sin la referencia.
    await ds.query(`DELETE FROM tab_sueldo_empleado WHERE empleado_id = $1`, [empleadoId]);
    const [sinSueldo] = await ds.query(`SELECT sueldo_empleado_id FROM tab_pago_sueldo WHERE id = $1`, [r.pagoId]);
    expect(sinSueldo.sueldo_empleado_id).toBeNull();
  });

  it('ILA-0045: TBL-34 filtra por empleado y período, con los extremos incluidos', async () => {
    const a = await new RegistrarEmpleado(uow).ejecutar(empleado(11), gerente);
    const b = await new RegistrarEmpleado(uow).ejecutar(empleado(12), gerente);
    const pagar = (empleadoId: number, fechaPago: string) =>
      new RegistrarPagoSueldo(uow).ejecutar({ empleadoId, monto: 500, fechaPago }, gerente);
    const p1 = await pagar(a.empleadoId, '2026-09-30');
    const p2 = await pagar(a.empleadoId, '2026-10-31');
    const p3 = await pagar(b.empleadoId, '2026-10-15');

    const consulta = new ConsultarPagosSueldo(new ConsultaPagosSueldoTypeORM(ds));
    const ids = async (filtros: Record<string, unknown>) => (await consulta.listar(gerente, filtros)).map((p) => p.id);
    expect(await ids({ empleadoId: String(a.empleadoId) })).toEqual([p2.pagoId, p1.pagoId]);
    const octubre = await ids({ desde: '2026-10-01', hasta: '2026-10-31' });
    expect(octubre).toEqual(expect.arrayContaining([p2.pagoId, p3.pagoId]));
    expect(octubre).not.toContain(p1.pagoId);
    expect(await ids({ empleadoId: String(b.empleadoId), hasta: '2026-10-14' })).toEqual([]);
    await expect(consulta.listar(gerente, { desde: '2026-10-31', hasta: '2026-10-01' })).rejects.toMatchObject({
      codigo: 'MSG-113',
    });
  });

  it('ILA-0046: actualiza monto y fecha de vigencia del sueldo; MSG-115 si ya fue eliminado', async () => {
    const { empleadoId } = await new RegistrarEmpleado(uow).ejecutar(empleado(13), gerente);
    const [{ id: sueldoId }] = await ds.query(`SELECT id FROM tab_sueldo_empleado WHERE empleado_id = $1`, [empleadoId]);
    const actualizar = new ActualizarSueldo(uow);

    const r = await actualizar.ejecutar(sueldoId, { monto: '2100.50', fechaVigencia: '2026-12-01' }, gerente);
    expect(r.codigo).toBe('MSG-116');
    const [fila] = await ds.query(
      `SELECT monto, fecha_vigencia::text AS fecha, vigente FROM tab_sueldo_empleado WHERE id = $1`,
      [sueldoId],
    );
    expect(fila).toMatchObject({ fecha: '2026-12-01', vigente: true });
    expect(Number(fila.monto)).toBe(2100.5);
    const [auditoria] = await ds.query(
      `SELECT detalle FROM tab_auditoria WHERE entidad = 'Tab_sueldo_empleado' AND entidad_id = $1 AND accion = 'ACTUALIZAR_SUELDO'`,
      [sueldoId],
    );
    expect(auditoria.detalle.anterior.monto).toBe(1800);

    // Otro Gerente lo elimina (ILA-0047) antes de que este guarde.
    await ds.query(`DELETE FROM tab_auditoria WHERE entidad = 'Tab_sueldo_empleado' AND entidad_id = $1`, [sueldoId]);
    await ds.query(`DELETE FROM tab_sueldo_empleado WHERE id = $1`, [sueldoId]);
    await expect(actualizar.ejecutar(sueldoId, { monto: '2200', fechaVigencia: '2026-12-01' }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-115',
    });
  });

  it('ILA-0047: elimina el sueldo conservando los pagos, permite registrar otro y responde MSG-127 si se repite', async () => {
    const { empleadoId } = await new RegistrarEmpleado(uow).ejecutar(empleado(14), gerente);
    const pago = await new RegistrarPagoSueldo(uow).ejecutar({ empleadoId, monto: 900, fechaPago: '2026-11-15' }, gerente);
    const [{ id: sueldoId }] = await ds.query(`SELECT id FROM tab_sueldo_empleado WHERE empleado_id = $1`, [empleadoId]);
    const eliminar = new EliminarSueldo(uow);

    try {
      expect((await eliminar.ejecutar(sueldoId, gerente)).codigo).toBe('MSG-128');
      expect(await ds.query(`SELECT 1 FROM tab_sueldo_empleado WHERE id = $1`, [sueldoId])).toHaveLength(0);
      const [p] = await ds.query(`SELECT sueldo_empleado_id FROM tab_pago_sueldo WHERE id = $1`, [pago.pagoId]);
      expect(p.sueldo_empleado_id).toBeNull();

      await expect(eliminar.ejecutar(sueldoId, gerente)).rejects.toMatchObject({ codigo: 'MSG-127' });
      // Sin sueldo vigente, ILA-0044 vuelve a aceptar un sueldo base para el empleado.
      const r = await new RegistrarSueldo(uow).ejecutar({ empleadoId, monto: 1900, fechaVigencia: '2026-12-01' }, gerente);
      expect(r.codigo).toBe('MSG-125');
    } finally {
      // limpiar() no alcanza la auditoría de un sueldo que ya no existe.
      await ds.query(`DELETE FROM tab_auditoria WHERE entidad = 'Tab_sueldo_empleado' AND entidad_id = $1`, [sueldoId]);
    }
  });

  it('un único sueldo vigente por empleado (índice parcial)', async () => {
    const r = await new RegistrarEmpleado(uow).ejecutar(empleado(3), gerente);
    await expect(
      ds.query(`INSERT INTO tab_sueldo_empleado (empleado_id, monto, fecha_vigencia) VALUES ($1, 2000, CURRENT_DATE)`, [
        r.empleadoId,
      ]),
    ).rejects.toThrow(/uq_sueldo_vigente_por_empleado/);
  });
});
