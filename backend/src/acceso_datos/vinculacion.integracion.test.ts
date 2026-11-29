import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { EmitirBoleta } from '../aplicacion/comprobantes/EmitirBoleta';
import { ProcesarPendientesSunat } from '../aplicacion/comprobantes/ProcesarPendientesSunat';
import { VincularComprobanteOrden } from '../aplicacion/ordenes/VincularComprobanteOrden';
import { TipoTransaccion } from '../dominio/comprobantes/TransaccionFacturable';
import { Modulos, Rol, type UsuarioAutenticado } from '../dominio/seguridad/permisos';
import { ServicioTributarioSimulado } from '../integraciones/sunat/ServicioTributarioSimulado';
import { crearFuenteDatos } from './fuenteDatos';
import { reiniciarCorrelativos } from './utilPruebas';
import { ConsultaComprobantesTypeORM } from './repositorios/comprobantes';
import { ConsultaOrdenesTypeORM } from './repositorios/ordenes';
import { UnidadDeTrabajoTypeORM } from './UnidadDeTrabajoTypeORM';

/**
 * ILA-0007 / CU-TAL-08 contra PostgreSQL REAL (npm run test:integracion):
 * orden Finalizado -> boleta (ILA-0018, SUNAT simulada) -> vinculación -> Entregado.
 * Datos de prueba: cliente DNI 99999907, motos «IT-VC-…», producto «ITV-…».
 */
const DNI = '99999907';
let ds: DataSource;
let gerente: UsuarioAutenticado;
let emitir: EmitirBoleta;
let vincular: VincularComprobanteOrden;
let productoId: number;
let contador = 0;

const MOTOS = `SELECT id FROM tab_moto WHERE numero_motor LIKE 'IT-VC-%'`;
const ORDENES = `SELECT id FROM tab_os WHERE moto_id IN (${MOTOS})`;
const COMPROBANTES = `SELECT id FROM tab_comprobante_oficial
  WHERE tipo_transaccion = 'ORDEN_SERVICIO' AND transaccion_id IN (${ORDENES})`;

async function limpiar() {
  await ds.query(
    `UPDATE tab_os SET comprobante_id = NULL, fecha_vinculacion = NULL, usuario_vinculacion = NULL
      WHERE id IN (${ORDENES})`,
  );
  await ds.query(
    `DELETE FROM tab_auditoria
      WHERE (entidad = 'Tab_comprobante_oficial' AND entidad_id IN (${COMPROBANTES}))
         OR (entidad = 'Tab_orden_servicio' AND entidad_id IN (${ORDENES}))`,
  );
  await ds.query(`DELETE FROM tab_comprobante_pendiente WHERE comprobante_id IN (${COMPROBANTES})`);
  await ds.query(`DELETE FROM tab_comprobante_oficial WHERE id IN (${COMPROBANTES})`);
  await ds.query(`DELETE FROM tab_dor WHERE orden_id IN (${ORDENES})`);
  await ds.query(`DELETE FROM tab_cs WHERE orden_id IN (${ORDENES})`);
  await ds.query(`DELETE FROM tab_p WHERE orden_id IN (${ORDENES})`);
  await ds.query(`DELETE FROM tab_trazabilidad WHERE orden_id IN (${ORDENES})`);
  await ds.query(`DELETE FROM tab_os WHERE id IN (${ORDENES})`);
  await ds.query(`DELETE FROM tab_moto WHERE numero_motor LIKE 'IT-VC-%'`);
  await ds.query(
    `UPDATE tab_serie_comprobante s SET ultimo_numero = COALESCE(
       (SELECT MAX(numero) FROM tab_comprobante_oficial co WHERE co.tipo_comprobante = s.tipo_comprobante AND co.serie = s.serie), 0)`,
  );
  await reiniciarCorrelativos(ds);
}

/** Orden Finalizado con proforma aprobada y conformidad; opcionalmente con servicio y repuesto. */
async function crearOrden(opciones: { servicio?: boolean; repuesto?: boolean } = {}): Promise<number> {
  const { servicio = true, repuesto = true } = opciones;
  contador += 1;
  const [{ id: clienteId }] = await ds.query(`SELECT id FROM tab_cliente WHERE numero_documento = $1`, [DNI]);
  const [{ id: motoId }] = await ds.query(
    `INSERT INTO tab_moto (marca, modelo, anio, color, numero_motor, numero_chasis, cliente_id)
     VALUES ('Prueba', 'IT', 2024, 'Azul', $1, $2, $3) RETURNING id`,
    [`IT-VC-MOT-${contador}`, `IT-VC-CHS-${contador}`, clienteId],
  );
  const [{ id: ordenId }] = await ds.query(
    `INSERT INTO tab_os (tipo_servicio, descripcion, estado, cliente_id, moto_id)
     VALUES ('REPARACION', 'Orden IT vinculación', 'FINALIZADO', $1, $2) RETURNING id`,
    [clienteId, motoId],
  );
  const [{ id: proformaId }] = await ds.query(
    `INSERT INTO tab_p (estado, total, cliente_id, orden_id) VALUES ('APROBADA', 100, $1, $2) RETURNING id`,
    [clienteId, ordenId],
  );
  await ds.query(
    `INSERT INTO tab_dp (proforma_id, tipo_item, descripcion, cantidad, costo_unit, subtotal)
     VALUES ($1, $2, 'Partida IT', 1, 100, 100)`,
    [proformaId, servicio ? 'SERVICIO' : 'REPUESTO'],
  );
  await ds.query(
    `INSERT INTO tab_cs (orden_id, proforma_id, kilometraje, trabajos_realizados, insumos_empleados, precio_total, firma_cliente, usuario_id)
     VALUES ($1, $2, 100, 'Trabajo IT', 'Insumo IT', 100, '\\x89504e470d0a1a0a00'::bytea, $3)`,
    [ordenId, proformaId, gerente.id],
  );
  if (repuesto) {
    await ds.query(
      `INSERT INTO tab_dor (orden_id, producto_id, cantidad, precio_unitario, usuario_id) VALUES ($1, $2, 1, 25, $3)`,
      [ordenId, productoId, gerente.id],
    );
  }
  return Number(ordenId);
}

const boleta = (ordenId: number) =>
  emitir.ejecutar({ tipoTransaccion: TipoTransaccion.ORDEN_SERVICIO, transaccionId: ordenId }, gerente);
const estadoOrden = async (id: number) =>
  (await ds.query(`SELECT estado, comprobante_id FROM tab_os WHERE id = $1`, [id]))[0] as {
    estado: string;
    comprobante_id: number | null;
  };

beforeAll(async () => {
  ds = crearFuenteDatos();
  await ds.initialize();
  const [g] = await ds.query(`SELECT id FROM tab_usuario WHERE usuario = 'gerente'`);
  gerente = {
    id: Number(g.id),
    usuario: 'gerente',
    nombreCompleto: 'Gerente',
    rol: Rol.GERENTE,
    modulos: [Modulos.ORDENES_SERVICIO, Modulos.COMPROBANTES],
  };
  await ds.query(
    `INSERT INTO tab_cliente (tipo_documento, numero_documento, nombre_razon_social)
     VALUES ('DNI', $1, 'Cliente IT vinculación') ON CONFLICT (numero_documento) DO NOTHING`,
    [DNI],
  );
  // Cualquier producto existente sirve para el renglón de tab_DOR (no se toca su stock).
  const [p] = await ds.query(`SELECT id FROM tab_producto ORDER BY id LIMIT 1`);
  productoId = Number(p.id);
});

beforeEach(async () => {
  await limpiar();
  const uow = new UnidadDeTrabajoTypeORM(ds);
  const sunat = new ServicioTributarioSimulado('NORMAL', 0);
  emitir = new EmitirBoleta(uow, new ProcesarPendientesSunat(uow, sunat));
  vincular = new VincularComprobanteOrden(uow, new ConsultaOrdenesTypeORM(ds), new ConsultaComprobantesTypeORM(ds));
});

afterAll(async () => {
  await limpiar();
  await ds.query(`DELETE FROM tab_cliente WHERE numero_documento = $1`, [DNI]);
  await ds.destroy();
});

describe('ILA-0007 contra db_siger', () => {
  it('flujo completo: Pendiente de Facturación -> boleta -> vinculación -> Entregado', async () => {
    const ordenId = await crearOrden();

    // SEL-04: aparece como pendiente de facturación
    const antes = await vincular.porVincular(gerente);
    expect(antes.find((o) => o.id === ordenId)).toMatchObject({ comprobanteEmitido: false });
    await expect(vincular.buscarComprobante(gerente, ordenId)).rejects.toMatchObject({ codigo: 'PENDIENTE-FACTURACION' });

    // ILA-0018 emite la boleta, pero la orden sigue Finalizado
    await boleta(ordenId);
    expect(await estadoOrden(ordenId)).toEqual({ estado: 'FINALIZADO', comprobante_id: null });

    // BTN-10: vista previa LBL-05 con los ítems facturados
    const doc = await vincular.buscarComprobante(gerente, ordenId);
    expect(doc).toMatchObject({ estado: 'EMITIDO', total: 100 });

    // Paso 2: TBL-07 servicios y TBL-02 repuestos
    const detalle = await vincular.detalle(gerente, ordenId);
    expect(detalle.servicios).toHaveLength(1);
    expect(detalle.repuestos).toHaveLength(1);
    expect(detalle.bloqueo).toBeNull();

    // BTN-11: vínculo + Entregado + trazabilidad, en una transacción
    const r = await vincular.confirmar(gerente, ordenId, { comprobanteId: doc.id });
    expect(r).toMatchObject({ codigo: 'LBL-01', estado: 'ENTREGADO' });
    expect(await estadoOrden(ordenId)).toEqual({ estado: 'ENTREGADO', comprobante_id: doc.id });
    expect(
      await ds.query(`SELECT estado_anterior, estado_nuevo FROM tab_trazabilidad WHERE orden_id = $1`, [ordenId]),
    ).toEqual([{ estado_anterior: 'FINALIZADO', estado_nuevo: 'ENTREGADO' }]);

    // Ya no figura en SEL-04 y no se puede vincular otra vez (RN-TAL-17)
    expect((await vincular.porVincular(gerente)).some((o) => o.id === ordenId)).toBe(false);
    await expect(vincular.confirmar(gerente, ordenId, { comprobanteId: doc.id })).rejects.toMatchObject({
      codigo: 'ORDEN-YA-VINCULADA',
    });
  });

  it('dos confirmaciones simultáneas: solo una vincula y queda una sola trazabilidad', async () => {
    const ordenId = await crearOrden();
    await boleta(ordenId);
    const doc = await vincular.buscarComprobante(gerente, ordenId);

    const resultados = await Promise.allSettled([
      vincular.confirmar(gerente, ordenId, { comprobanteId: doc.id }),
      vincular.confirmar(gerente, ordenId, { comprobanteId: doc.id }),
    ]);
    expect(resultados.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect(await ds.query(`SELECT 1 FROM tab_trazabilidad WHERE orden_id = $1`, [ordenId])).toHaveLength(1);
  });

  it('una orden sin repuestos en tab_DOR no se vincula (RN-TAL-16) y sigue Finalizado', async () => {
    const ordenId = await crearOrden({ repuesto: false });
    await boleta(ordenId);
    const doc = await vincular.buscarComprobante(gerente, ordenId);

    expect((await vincular.detalle(gerente, ordenId)).bloqueo).toMatchObject({ codigo: 'ORDEN-SIN-PARTIDAS' });
    await expect(vincular.confirmar(gerente, ordenId, { comprobanteId: doc.id })).rejects.toMatchObject({
      codigo: 'ORDEN-SIN-PARTIDAS',
    });
    expect(await estadoOrden(ordenId)).toEqual({ estado: 'FINALIZADO', comprobante_id: null });
  });

  it('una orden sin servicios no se vincula (RN-TAL-16)', async () => {
    const ordenId = await crearOrden({ servicio: false });
    await boleta(ordenId);
    const doc = await vincular.buscarComprobante(gerente, ordenId);
    await expect(vincular.confirmar(gerente, ordenId, { comprobanteId: doc.id })).rejects.toMatchObject({
      codigo: 'ORDEN-SIN-PARTIDAS',
    });
  });
});
