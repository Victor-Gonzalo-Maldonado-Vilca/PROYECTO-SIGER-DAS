import { beforeEach, describe, expect, it } from 'vitest';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import { EstadoComprobante } from '../../dominio/comprobantes/Comprobante';
import type { ConsultaComprobantes } from '../../dominio/comprobantes/repositorios';
import { EstadoOrden } from '../../dominio/ordenes/OrdenServicio';
import type { ConsultaOrdenes } from '../../dominio/ordenes/repositorios';
import { motivoNoVinculable, type OrdenParaVinculacion } from '../../dominio/ordenes/VinculacionComprobante';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { VincularComprobanteOrden } from './VincularComprobanteOrden';

type Comprobante = { id: number; estado: EstadoComprobante; clienteId: number; numeroCompleto: string };

/** Base falsa con ROLLBACK: solo se confirma si el caso de uso no lanza error. */
class BaseFalsa {
  orden: OrdenParaVinculacion = {
    id: 1,
    nroOrden: 'ORD-2026-0005',
    estado: EstadoOrden.FINALIZADO,
    clienteId: 3,
    comprobanteId: null,
    servicios: 1,
    repuestos: 2,
  };
  comprobante: Comprobante | null = { id: 13, estado: EstadoComprobante.EMITIDO, clienteId: 3, numeroCompleto: 'B001-00000002' };
  historial: Array<{ anterior: EstadoOrden | null; nuevo: EstadoOrden }> = [];
}

class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx: BaseFalsa = structuredClone(this.bd);
    const resultado = await trabajo({
      ordenes: {
        bloquearParaVinculacion: async (id: number) => (id === tx.orden.id ? { ...tx.orden } : null),
        vincularComprobante: async (_id: number, comprobanteId: number) => {
          tx.orden.comprobanteId = comprobanteId;
          tx.orden.estado = EstadoOrden.ENTREGADO;
        },
      },
      comprobantes: { vigenteDeTransaccion: async () => (tx.comprobante ? { ...tx.comprobante } : null) },
      historialOrden: {
        registrar: async (e: { anterior: EstadoOrden | null; nuevo: EstadoOrden }) => {
          tx.historial.push({ anterior: e.anterior, nuevo: e.nuevo });
        },
      },
      auditoria: { registrar: async () => undefined },
    } as unknown as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const usuario = (rol: Rol): UsuarioAutenticado => ({
  id: 1,
  usuario: rol.toLowerCase(),
  nombreCompleto: rol,
  rol,
  modulos: [Modulos.ORDENES_SERVICIO],
});

describe('motivoNoVinculable (precondiciones de CU-TAL-08, RN-TAL-16)', () => {
  const base: OrdenParaVinculacion = {
    id: 1,
    nroOrden: 'ORD-1',
    estado: EstadoOrden.FINALIZADO,
    clienteId: 1,
    comprobanteId: null,
    servicios: 1,
    repuestos: 1,
  };

  it('una orden Finalizado con servicio y repuesto es vinculable', () => {
    expect(motivoNoVinculable(base)).toBeNull();
  });

  it.each([EstadoOrden.EN_PROCESO, EstadoOrden.POR_ENTREGAR, EstadoOrden.ENTREGADO, EstadoOrden.CANCELADO])(
    'el estado %s no es vinculable',
    (estado) => {
      expect(motivoNoVinculable({ ...base, estado })?.codigo).toBe('ORDEN-NO-FINALIZADA');
    },
  );

  it('exige al menos un servicio y al menos un repuesto (flujo 2.a)', () => {
    expect(motivoNoVinculable({ ...base, servicios: 0 })?.mensaje).toBe(
      'La orden debe contener al menos un servicio y un repuesto registrado.',
    );
    expect(motivoNoVinculable({ ...base, repuestos: 0 })?.codigo).toBe('ORDEN-SIN-PARTIDAS');
  });

  it('una orden ya vinculada no se vuelve a vincular (RN-TAL-17)', () => {
    expect(motivoNoVinculable({ ...base, comprobanteId: 9 })?.codigo).toBe('ORDEN-YA-VINCULADA');
  });
});

describe('VincularComprobanteOrden.confirmar (ILA-0007 pasos 9 a 12)', () => {
  let bd: BaseFalsa;
  let caso: VincularComprobanteOrden;

  beforeEach(() => {
    bd = new BaseFalsa();
    caso = new VincularComprobanteOrden(
      new UnidadDeTrabajoFalsa(bd),
      {} as ConsultaOrdenes,
      {} as ConsultaComprobantes,
    );
  });

  it('vincula el comprobante, pasa la orden a Entregado y registra la trazabilidad', async () => {
    const r = await caso.confirmar(usuario(Rol.GERENTE), 1, { comprobanteId: 13 });

    expect(r).toMatchObject({ codigo: 'LBL-01', estado: EstadoOrden.ENTREGADO, comprobante: 'B001-00000002' });
    expect(bd.orden).toMatchObject({ comprobanteId: 13, estado: EstadoOrden.ENTREGADO });
    expect(bd.historial).toEqual([{ anterior: EstadoOrden.FINALIZADO, nuevo: EstadoOrden.ENTREGADO }]);
  });

  it('sin comprobante emitido: «Pendiente de Facturación» y la orden sigue Finalizado (flujo 4.a)', async () => {
    bd.comprobante = null;
    await expect(caso.confirmar(usuario(Rol.GERENTE), 1, { comprobanteId: 13 })).rejects.toMatchObject({
      codigo: 'PENDIENTE-FACTURACION',
    });
    expect(bd.orden.estado).toBe(EstadoOrden.FINALIZADO);
  });

  it('un comprobante aún no aceptado por SUNAT (GENERADO) no se puede vincular', async () => {
    bd.comprobante!.estado = EstadoComprobante.GENERADO;
    await expect(caso.confirmar(usuario(Rol.GERENTE), 1, { comprobanteId: 13 })).rejects.toMatchObject({
      codigo: 'PENDIENTE-FACTURACION',
    });
  });

  it('rechaza si el comprobante no es el que el actor revisó', async () => {
    await expect(caso.confirmar(usuario(Rol.GERENTE), 1, { comprobanteId: 99 })).rejects.toMatchObject({
      codigo: 'COMPROBANTE-CAMBIO',
    });
    expect(bd.historial).toHaveLength(0);
  });

  it('rechaza un comprobante de otro cliente', async () => {
    bd.comprobante!.clienteId = 8;
    await expect(caso.confirmar(usuario(Rol.GERENTE), 1, { comprobanteId: 13 })).rejects.toMatchObject({
      codigo: 'COMPROBANTE-OTRO-CLIENTE',
    });
  });

  it('rechaza una orden sin repuestos (RN-TAL-16)', async () => {
    bd.orden.repuestos = 0;
    await expect(caso.confirmar(usuario(Rol.GERENTE), 1, { comprobanteId: 13 })).rejects.toMatchObject({
      codigo: 'ORDEN-SIN-PARTIDAS',
    });
  });

  it('exige haber buscado el comprobante antes de confirmar', async () => {
    await expect(caso.confirmar(usuario(Rol.GERENTE), 1, {})).rejects.toMatchObject({ codigo: 'VAL-COMPROBANTE' });
  });

  it('solo el gerente (ACT-0001) puede vincular', async () => {
    await expect(caso.confirmar(usuario(Rol.MECANICO), 1, { comprobanteId: 13 })).rejects.toBeInstanceOf(
      ErrorAutorizacion,
    );
  });
});
