import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { EliminarComprobantePendiente } from '../aplicacion/comprobantes/EliminarComprobantePendiente';
import { EmitirBoleta } from '../aplicacion/comprobantes/EmitirBoleta';
import { EmitirFactura } from '../aplicacion/comprobantes/EmitirFactura';
import { EnviarComprobanteSunat } from '../aplicacion/comprobantes/EnviarComprobanteSunat';
import { GenerarComprobante } from '../aplicacion/comprobantes/GenerarComprobante';
import { ProcesarPendientesSunat } from '../aplicacion/comprobantes/ProcesarPendientesSunat';
import { ActualizarDatosFiscales } from '../aplicacion/fiscal/ActualizarDatosFiscales';
import { ConsultarDatosFiscales } from '../aplicacion/fiscal/ConsultarDatosFiscales';
import { EliminarDatosFiscales } from '../aplicacion/fiscal/EliminarDatosFiscales';
import { RegistrarDatosFiscales } from '../aplicacion/fiscal/RegistrarDatosFiscales';
import { RegistrarVentaRepuesto } from '../aplicacion/inventario/RegistrarVentaRepuesto';
import { GenerarComprobanteVentaMoto } from '../aplicacion/ventas/GenerarComprobanteVentaMoto';
import { TipoTransaccion } from '../dominio/comprobantes/TransaccionFacturable';
import { Modulos, Rol, type UsuarioAutenticado } from '../dominio/seguridad/permisos';
import { ServicioTributarioSimulado } from '../integraciones/sunat/ServicioTributarioSimulado';
import { crearFuenteDatos } from './fuenteDatos';
import { ConsultaDatosFiscalesTypeORM } from './repositorios/datosFiscales';
import { UnidadDeTrabajoTypeORM } from './UnidadDeTrabajoTypeORM';

/**
 * Fases 0 y 1 del Integrante 3 contra PostgreSQL REAL (pnpm test:integracion):
 * datos fiscales (ILA-0071 a 0074), venta de repuestos, factura, comprobante general y el
 * ciclo LISTO -> GENERADO -> EMITIDO (ILA-0016, 0019, 0020, 0021 y 0022).
 * Datos de prueba: DNI 99999911, RUC 20999999911, motores «IT-M8-» y categoría «IT M8».
 */
const DNI = '99999911';
const RUC = '20999999911';
const RUC_FISCAL = '20999999912';
let ds: DataSource;
let uow: UnidadDeTrabajoTypeORM;
let sunat: ServicioTributarioSimulado;
let procesador: ProcesarPendientesSunat;
let usuario: UsuarioAutenticado;
let desde: Date;
let contador = 0;

const MOTOS = `SELECT id FROM tab_moto WHERE numero_motor LIKE 'IT-M8-%'`;
const VENTAS = `SELECT id FROM tab_venta_moto WHERE moto_id IN (${MOTOS})`;
const CLIENTES = `SELECT id FROM tab_cliente WHERE numero_documento IN ('${DNI}', '${RUC}')`;
const VENTAS_REP = `SELECT id FROM tab_venta_repuesto WHERE cliente_id IN (${CLIENTES})`;
const COMPROBANTES = `SELECT id FROM tab_comprobante_oficial
  WHERE (tipo_transaccion = 'VENTA_MOTO' AND transaccion_id IN (${VENTAS}))
     OR (tipo_transaccion = 'VENTA_REPUESTO' AND transaccion_id IN (${VENTAS_REP}))`;
const PRODUCTOS = `SELECT id FROM tab_producto WHERE codigo_barras LIKE 'IT-M8-%'`;

async function limpiar() {
  await ds.query(`DELETE FROM tab_auditoria WHERE entidad = 'Tab_comprobante_oficial' AND entidad_id IN (${COMPROBANTES})`);
  await ds.query(`DELETE FROM tab_comprobante_pendiente WHERE comprobante_id IN (${COMPROBANTES})`);
  await ds.query(`DELETE FROM tab_comprobante_oficial WHERE id IN (${COMPROBANTES})`);
  await ds.query(`DELETE FROM tab_auditoria WHERE entidad = 'Tab_venta_repuesto' AND entidad_id IN (${VENTAS_REP})`);
  await ds.query(`DELETE FROM tab_venta_repuesto WHERE id IN (${VENTAS_REP})`);
  await ds.query(`DELETE FROM tab_movimiento_producto WHERE producto_id IN (${PRODUCTOS})`);
  await ds.query(`DELETE FROM tab_producto WHERE id IN (${PRODUCTOS})`);
  await ds.query(`DELETE FROM tab_categoria WHERE nombre = 'IT M8'`);
  await ds.query(`DELETE FROM tab_venta_moto WHERE id IN (${VENTAS})`);
  await ds.query(`DELETE FROM tab_moto WHERE numero_motor LIKE 'IT-M8-%'`);
  // La serie vuelve al último número realmente usado (sin huecos en la BD de desarrollo).
  await ds.query(
    `UPDATE tab_serie_comprobante s SET ultimo_numero = COALESCE(
       (SELECT MAX(numero) FROM tab_comprobante_oficial co WHERE co.tipo_comprobante = s.tipo_comprobante AND co.serie = s.serie), 0)`,
  );
}

async function ventaMoto(documento: string, precio = 118): Promise<number> {
  contador += 1;
  const [{ id: motoId }] = await ds.query(
    `INSERT INTO tab_moto (marca, modelo, anio, color, numero_motor, numero_chasis)
     VALUES ('Prueba', 'M8', 2026, 'Negro', $1, $2) RETURNING id`,
    [`IT-M8-MOT-${contador}`, `IT-M8-CHS-${contador}`],
  );
  const [{ id }] = await ds.query(
    `INSERT INTO tab_venta_moto (precio, estado, moto_id, cliente_id, usuario_id)
     SELECT $1, 'CON_CLIENTE', $2, c.id, $3 FROM tab_cliente c WHERE c.numero_documento = $4 RETURNING id`,
    [precio, motoId, usuario.id, documento],
  );
  return Number(id);
}

async function producto(stock = 10, precio = 59): Promise<number> {
  contador += 1;
  const [{ id: categoriaId }] = await ds.query(
    `INSERT INTO tab_categoria (nombre, tipo, subcategoria) VALUES ('IT M8', 'REPUESTOS', 'REPUESTO')
     ON CONFLICT DO NOTHING RETURNING id`,
  ).then(async (r: Array<{ id: number }>) => (r.length ? r : ds.query(`SELECT id FROM tab_categoria WHERE nombre = 'IT M8'`)));
  const [{ id }] = await ds.query(
    `INSERT INTO tab_producto (nombre, categoria_id, codigo_barras, stock_actual, precio_venta)
     VALUES ('IT Pastilla de freno', $1, $2, $3, $4) RETURNING id`,
    [categoriaId, `IT-M8-${contador}`, stock, precio],
  );
  return Number(id);
}

const clienteId = async (doc: string) => Number((await ds.query(`SELECT id FROM tab_cliente WHERE numero_documento = $1`, [doc]))[0].id);
const estadoComprobante = async (id: number) =>
  (await ds.query(`SELECT estado, serie, numero FROM tab_comprobante_oficial WHERE id = $1`, [id]))[0];
const ultimoNumero = async (serie: string) =>
  Number((await ds.query(`SELECT ultimo_numero FROM tab_serie_comprobante WHERE serie = $1`, [serie]))[0].ultimo_numero);

beforeAll(async () => {
  ds = crearFuenteDatos();
  await ds.initialize();
  desde = new Date();
  const [g] = await ds.query(`SELECT id FROM tab_usuario WHERE usuario = 'gerente'`);
  usuario = {
    id: Number(g.id),
    usuario: 'gerente',
    nombreCompleto: 'Gerente',
    rol: Rol.GERENTE,
    modulos: [Modulos.COMPROBANTES, Modulos.VENTAS, Modulos.INVENTARIO],
  };
  await ds.query(
    `INSERT INTO tab_cliente (tipo_documento, numero_documento, nombre_razon_social) VALUES
       ('DNI', $1, 'Cliente IT M8 natural'), ('RUC', $2, 'Cliente IT M8 jurídico S.A.C.')
     ON CONFLICT (numero_documento) DO NOTHING`,
    [DNI, RUC],
  );
});

beforeEach(async () => {
  await limpiar();
  uow = new UnidadDeTrabajoTypeORM(ds);
  sunat = new ServicioTributarioSimulado('NORMAL', 0);
  procesador = new ProcesarPendientesSunat(uow, sunat);
});

afterAll(async () => {
  await limpiar();
  await ds.query(`DELETE FROM tab_cliente WHERE numero_documento IN ($1, $2)`, [DNI, RUC]);
  await ds.destroy();
});

describe('Venta de repuestos (D4)', () => {
  it('descuenta el stock, deja el kardex y la venta con su detalle en una transacción', async () => {
    const productoId = await producto(10, 59);
    const r = await new RegistrarVentaRepuesto(uow).ejecutar(
      { clienteId: await clienteId(DNI), items: [{ productoId, cantidad: 3 }] },
      usuario,
    );
    expect(r.total).toBe(177);
    expect(r.nroVenta).toMatch(/^VR-\d{4}-\d{4}$/);
    expect(Number((await ds.query(`SELECT stock_actual FROM tab_producto WHERE id = $1`, [productoId]))[0].stock_actual)).toBe(7);
    const mov = await ds.query(`SELECT tipo, cantidad, destino_tipo FROM tab_movimiento_producto WHERE producto_id = $1`, [productoId]);
    expect(mov).toEqual([{ tipo: 'SALIDA', cantidad: 3, destino_tipo: 'CLIENTE' }]);
    const det = await ds.query(`SELECT cantidad, precio_unit, subtotal FROM tab_detalle_venta_repuesto WHERE venta_id = $1`, [r.ventaId]);
    expect(det.map((d: Record<string, string>) => [Number(d.cantidad), Number(d.precio_unit), Number(d.subtotal)])).toEqual([[3, 59, 177]]);
  });

  it('stock insuficiente: no queda ni la venta ni el movimiento', async () => {
    const productoId = await producto(2);
    await expect(
      new RegistrarVentaRepuesto(uow).ejecutar({ clienteId: await clienteId(DNI), items: [{ productoId, cantidad: 5 }] }, usuario),
    ).rejects.toMatchObject({ codigo: 'MSG-168' });
    expect(Number((await ds.query(`SELECT stock_actual FROM tab_producto WHERE id = $1`, [productoId]))[0].stock_actual)).toBe(2);
    expect(await ds.query(`SELECT 1 FROM tab_venta_repuesto WHERE id IN (${VENTAS_REP})`)).toHaveLength(0);
  });

  it('5 ventas simultáneas de 3 u. con stock 10: solo 3 pasan y el stock nunca es negativo', async () => {
    const productoId = await producto(10);
    const cliente = await clienteId(DNI);
    const caso = new RegistrarVentaRepuesto(uow);
    const r = await Promise.allSettled(
      Array.from({ length: 5 }, () => caso.ejecutar({ clienteId: cliente, items: [{ productoId, cantidad: 3 }] }, usuario)),
    );
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(3);
    expect(Number((await ds.query(`SELECT stock_actual FROM tab_producto WHERE id = $1`, [productoId]))[0].stock_actual)).toBe(1);
  });

  it('se factura: la venta pasa a COMPROBANTE_EMITIDO cuando SUNAT acepta (boleta, DNI)', async () => {
    const productoId = await producto();
    const venta = await new RegistrarVentaRepuesto(uow).ejecutar({ clienteId: await clienteId(DNI), items: [{ productoId, cantidad: 1 }] }, usuario);
    const r = await new EmitirBoleta(uow, procesador).ejecutar({ tipoTransaccion: TipoTransaccion.VENTA_REPUESTO, transaccionId: venta.ventaId }, usuario);
    expect(r).toMatchObject({ codigo: 'MSG-62', emitido: true });
    expect((await ds.query(`SELECT estado FROM tab_venta_repuesto WHERE id = $1`, [venta.ventaId]))[0].estado).toBe('COMPROBANTE_EMITIDO');
  });
});

describe('ILA-0019 y ILA-0020: factura y comprobante general', () => {
  it('factura a un cliente con RUC: serie F001 correlativa y venta emitida', async () => {
    const antes = await ultimoNumero('F001');
    const venta = await ventaMoto(RUC);
    const r = await new EmitirFactura(uow, procesador).ejecutar({ tipoTransaccion: TipoTransaccion.VENTA_MOTO, transaccionId: venta }, usuario);
    expect(r).toMatchObject({ codigo: 'MSG-62', tipo: 'FACTURA', emitido: true });
    expect(r.numeroCompleto).toBe(`F001-${String(antes + 1).padStart(8, '0')}`);
    expect((await ds.query(`SELECT estado FROM tab_venta_moto WHERE id = $1`, [venta]))[0].estado).toBe('COMPROBANTE_EMITIDO');
  });

  it('una factura a un cliente con DNI se rechaza y no consume número', async () => {
    const antes = await ultimoNumero('F001');
    const venta = await ventaMoto(DNI);
    await expect(
      new EmitirFactura(uow, procesador).ejecutar({ tipoTransaccion: TipoTransaccion.VENTA_MOTO, transaccionId: venta }, usuario),
    ).rejects.toMatchObject({ codigo: 'VAL-FACTURA' });
    expect(await ultimoNumero('F001')).toBe(antes);
  });

  it('dos facturas simultáneas de la misma venta: una sola y sin huecos', async () => {
    const antes = await ultimoNumero('F001');
    const venta = await ventaMoto(RUC);
    const caso = new EmitirFactura(uow, procesador);
    const r = await Promise.allSettled([1, 2].map(() => caso.ejecutar({ tipoTransaccion: TipoTransaccion.VENTA_MOTO, transaccionId: venta }, usuario)));
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect(await ultimoNumero('F001')).toBe(antes + 1);
  });

  it('el comprobante general elige boleta o factura según la personería', async () => {
    const caso = new GenerarComprobante(uow, procesador);
    const natural = await caso.ejecutar({ tipoTransaccion: TipoTransaccion.VENTA_MOTO, transaccionId: await ventaMoto(DNI) }, usuario);
    const juridica = await caso.ejecutar({ tipoTransaccion: TipoTransaccion.VENTA_MOTO, transaccionId: await ventaMoto(RUC) }, usuario);
    expect([natural.tipo, juridica.tipo]).toEqual(['BOLETA', 'FACTURA']);
  });
});

describe('ILA-0016, ILA-0022 e ILA-0021: ciclo LISTO -> GENERADO -> EMITIDO', () => {
  it('ILA-0016 crea el comprobante LISTO sin serie ni número y sin consumir la serie', async () => {
    const antes = await ultimoNumero('F001');
    const venta = await ventaMoto(RUC);
    const r = await new GenerarComprobanteVentaMoto(uow).ejecutar({ ventaId: venta }, usuario);
    expect(r.codigo).toBe('MSG-55');
    expect(await estadoComprobante(r.comprobanteId)).toEqual({ estado: 'LISTO', serie: null, numero: null });
    expect(await ultimoNumero('F001')).toBe(antes);
    // La venta ya cuenta como «con comprobante»: no se genera un segundo.
    await expect(new GenerarComprobanteVentaMoto(uow).ejecutar({ ventaId: venta }, usuario)).rejects.toThrow();
  });

  it('la BD no admite un comprobante numerado en LISTO ni uno BORRADOR con número', async () => {
    const venta = await ventaMoto(RUC);
    const { comprobanteId } = await new GenerarComprobanteVentaMoto(uow).ejecutar({ ventaId: venta }, usuario);
    await expect(ds.query(`UPDATE tab_comprobante_oficial SET serie = 'F001' WHERE id = $1`, [comprobanteId])).rejects.toThrow();
    await expect(
      ds.query(`UPDATE tab_comprobante_oficial SET estado = 'GENERADO' WHERE id = $1`, [comprobanteId]),
    ).rejects.toThrow();
  });

  it('ILA-0022 toma el número al confirmar y SUNAT lo emite; la venta pasa a COMPROBANTE_EMITIDO', async () => {
    const antes = await ultimoNumero('F001');
    const venta = await ventaMoto(RUC);
    const { comprobanteId } = await new GenerarComprobanteVentaMoto(uow).ejecutar({ ventaId: venta }, usuario);
    const r = await new EnviarComprobanteSunat(uow, procesador).ejecutar(comprobanteId, usuario);
    expect(r).toMatchObject({ codigo: 'MSG-73', emitido: true });
    expect(r.numeroCompleto).toBe(`F001-${String(antes + 1).padStart(8, '0')}`);
    expect((await estadoComprobante(comprobanteId)).estado).toBe('EMITIDO');
    expect((await ds.query(`SELECT estado FROM tab_venta_moto WHERE id = $1`, [venta]))[0].estado).toBe('COMPROBANTE_EMITIDO');
  });

  it('ILA-0022 con SUNAT caída: queda numerado y el reintento posterior lo emite', async () => {
    sunat.modo = 'CAIDO';
    const venta = await ventaMoto(DNI);
    const { comprobanteId } = await new GenerarComprobanteVentaMoto(uow).ejecutar({ ventaId: venta }, usuario);
    const r = await new EnviarComprobanteSunat(uow, procesador).ejecutar(comprobanteId, usuario);
    expect(r.codigo).toBe('MSG-61');
    expect((await estadoComprobante(comprobanteId)).estado).toBe('GENERADO');
    sunat.modo = 'NORMAL';
    await ds.query(`UPDATE tab_comprobante_pendiente SET proximo_intento = NOW() WHERE comprobante_id = $1`, [comprobanteId]);
    await procesador.procesarSiguiente(comprobanteId);
    expect((await estadoComprobante(comprobanteId)).estado).toBe('EMITIDO');
  });

  it('dos envíos simultáneos del mismo LISTO: uno solo y un único número', async () => {
    const antes = await ultimoNumero('B001');
    const venta = await ventaMoto(DNI);
    const { comprobanteId } = await new GenerarComprobanteVentaMoto(uow).ejecutar({ ventaId: venta }, usuario);
    const caso = new EnviarComprobanteSunat(uow, procesador);
    const r = await Promise.allSettled([1, 2].map(() => caso.ejecutar(comprobanteId, usuario)));
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect(await ultimoNumero('B001')).toBe(antes + 1);
  });

  it('ILA-0021 elimina un LISTO, deja la venta libre y no deja huecos en la serie', async () => {
    const antes = await ultimoNumero('F001');
    const venta = await ventaMoto(RUC);
    const { comprobanteId } = await new GenerarComprobanteVentaMoto(uow).ejecutar({ ventaId: venta }, usuario);
    const r = await new EliminarComprobantePendiente(uow).ejecutar(comprobanteId, usuario);
    expect(r.codigo).toBe('MSG-70');
    expect(await ds.query(`SELECT 1 FROM tab_comprobante_oficial WHERE id = $1`, [comprobanteId])).toHaveLength(0);
    expect((await ds.query(`SELECT estado FROM tab_venta_moto WHERE id = $1`, [venta]))[0].estado).toBe('CON_CLIENTE');
    // Se puede volver a generar y enviar: el primer número de la serie sigue libre.
    const otro = await new GenerarComprobanteVentaMoto(uow).ejecutar({ ventaId: venta }, usuario);
    const enviado = await new EnviarComprobanteSunat(uow, procesador).ejecutar(otro.comprobanteId, usuario);
    expect(enviado.numeroCompleto).toBe(`F001-${String(antes + 1).padStart(8, '0')}`);
  });

  it('ILA-0021 rechaza con MSG-69 un comprobante ya numerado y no borra nada', async () => {
    sunat.modo = 'CAIDO';
    const venta = await ventaMoto(DNI);
    const { comprobanteId } = await new GenerarComprobanteVentaMoto(uow).ejecutar({ ventaId: venta }, usuario);
    await new EnviarComprobanteSunat(uow, procesador).ejecutar(comprobanteId, usuario);
    await expect(new EliminarComprobantePendiente(uow).ejecutar(comprobanteId, usuario)).rejects.toMatchObject({ codigo: 'MSG-69' });
    expect(await estadoComprobante(comprobanteId)).toMatchObject({ estado: 'GENERADO' });
  });
});

describe('EDU-0018 / ILA-0071 a ILA-0074: datos fiscales', () => {
  const datos = (ruc = RUC_FISCAL) => ({
    razonSocial: 'IT Empresa M8 S.A.C.',
    ruc,
    direccionFiscal: 'Av. Prueba 123, Arequipa',
    representante: { nombres: 'Rep IT M8', dni: '99999913', cargo: 'Gerente' },
  });
  let demo: { id: number; version: number } | null = null;

  async function restaurarDemo() {
    await ds.query(`DELETE FROM tab_rl WHERE emisor_id IN (SELECT id FROM tab_e WHERE ruc = $1)`, [RUC_FISCAL]);
    await ds.query(`DELETE FROM tab_e WHERE ruc = $1`, [RUC_FISCAL]);
    if (demo) {
      await ds.query(`UPDATE tab_e SET activo = TRUE, version = $2 WHERE id = $1`, [demo.id, demo.version]);
      await ds.query(`UPDATE tab_rl SET activo = TRUE WHERE emisor_id = $1`, [demo.id]);
    }
    await ds.query(`DELETE FROM tab_auditoria WHERE entidad = 'Tab_E' AND fecha_hora >= $1`, [desde]);
  }

  beforeAll(async () => {
    const [e] = await ds.query(`SELECT id, version FROM tab_e WHERE activo`);
    demo = e ? { id: Number(e.id), version: Number(e.version) } : null;
  });
  afterAll(restaurarDemo);

  it('registro único, actualización con versión, consulta y baja lógica', async () => {
    const consultar = new ConsultarDatosFiscales(new ConsultaDatosFiscalesTypeORM(ds));
    const registrar = new RegistrarDatosFiscales(uow);
    const actualizar = new ActualizarDatosFiscales(uow);
    const eliminar = new EliminarDatosFiscales(uow);

    // Ya hay un emisor demo vigente: un segundo registro se rechaza con MSG-01.
    if (demo) await expect(registrar.ejecutar(datos(), usuario)).rejects.toMatchObject({ codigo: 'MSG-01' });
    if (demo) await eliminar.ejecutar(usuario);

    // Sin emisor activo no se puede emitir ningún comprobante.
    await expect(uow.ejecutar((r) => r.comprobantes.emisor())).rejects.toMatchObject({ codigo: 'SIN-EMISOR' });
    expect(await consultar.ejecutar(usuario)).toMatchObject({ codigo: 'MSG-02', datos: null });

    // Dos registros simultáneos: solo uno queda vigente.
    const r = await Promise.allSettled([registrar.ejecutar(datos(), usuario), registrar.ejecutar(datos(), usuario)]);
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    const rechazo = r.find((x) => x.status === 'rejected') as PromiseRejectedResult;
    expect(rechazo.reason).toMatchObject({ codigo: 'MSG-01' });

    const vigente = (await consultar.ejecutar(usuario)).datos!;
    expect(vigente.representante.dni).toBe('99999913');
    const nueva = await actualizar.ejecutar({ ...datos(), razonSocial: 'IT Empresa M8 Actualizada', version: vigente.version }, usuario);
    expect(nueva.version).toBe(vigente.version + 1);
    await expect(actualizar.ejecutar({ ...datos(), version: vigente.version }, usuario)).rejects.toMatchObject({ codigo: 'MSG-03' });

    // El nuevo emisor ya sirve para emitir.
    expect((await uow.ejecutar((x) => x.comprobantes.emisor())).razonSocial).toBe('IT Empresa M8 Actualizada');

    await eliminar.ejecutar(usuario);
    expect(await ds.query(`SELECT 1 FROM tab_e WHERE ruc = $1 AND NOT activo`, [RUC_FISCAL])).toHaveLength(1); // baja lógica, no DELETE
    await expect(eliminar.ejecutar(usuario)).rejects.toMatchObject({ codigo: 'MSG-02' });
  });
});
