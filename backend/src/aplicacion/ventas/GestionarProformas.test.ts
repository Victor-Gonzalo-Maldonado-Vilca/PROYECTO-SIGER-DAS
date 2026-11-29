import { beforeEach, describe, expect, it } from 'vitest';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import { EstadoOrden } from '../../dominio/ordenes/OrdenServicio';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { EstadoProforma, totalizar, validarPartidas, type PartidaProforma } from '../../dominio/ventas/Proforma';
import type { ProformaParaEdicion } from '../../dominio/ventas/repositorios';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { GestionarProformas } from './GestionarProformas';

/** Base falsa con ROLLBACK: solo se confirma si el caso de uso no lanza error. */
class BaseFalsa {
  orden = { id: 7, nroOrden: 'ORD-2026-0007', estado: EstadoOrden.EN_PROCESO, clienteId: 3 };
  clientes = [
    { id: 3, estado: 'ACTIVO' },
    { id: 4, estado: 'INACTIVO' },
  ];
  productos = [{ id: 10, codigo: 'PRD-00010', nombre: 'Bujía', precioVenta: 18.5 }];
  proformas: Array<ProformaParaEdicion & { total: number; partidas: PartidaProforma[] }> = [];
  historial: Array<{ anterior: EstadoOrden | null; nuevo: EstadoOrden }> = [];
}

class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx: BaseFalsa = structuredClone(this.bd);
    const buscar = (id: number) => tx.proformas.find((p) => p.id === id);
    const resultado = await trabajo({
      ordenes: {
        bloquearParaEdicion: async (id: number) => (id === tx.orden.id ? { ...tx.orden, version: 1, motoId: 1 } : null),
        cambiarEstado: async (_id: number, nuevo: EstadoOrden) => {
          tx.orden.estado = nuevo;
        },
      },
      historialOrden: {
        registrar: async (e: { anterior: EstadoOrden | null; nuevo: EstadoOrden }) => {
          tx.historial.push({ anterior: e.anterior, nuevo: e.nuevo });
        },
      },
      clientes: { bloquear: async (id: number) => tx.clientes.find((c) => c.id === id) ?? null },
      proformas: {
        productos: async (ids: number[]) => tx.productos.filter((p) => ids.includes(p.id)),
        activaDeOrden: async (ordenId: number) =>
          tx.proformas.find((p) => p.ordenId === ordenId && p.estado !== EstadoProforma.RECHAZADA)?.nroProforma ?? null,
        registrar: async (c: { clienteId: number; ordenId: number | null; total: number }) => {
          const id = tx.proformas.length + 1;
          const nroProforma = `PRO-2026-000${id}`;
          tx.proformas.push({
            id,
            nroProforma,
            estado: EstadoProforma.PENDIENTE,
            ordenId: c.ordenId,
            clienteId: c.clienteId,
            version: 1,
            facturada: false,
            total: c.total,
            partidas: [],
          });
          return { id, nroProforma };
        },
        guardarPartidas: async (id: number, partidas: PartidaProforma[]) => {
          buscar(id)!.partidas = partidas;
        },
        reemplazarPartidas: async (id: number, partidas: PartidaProforma[]) => {
          buscar(id)!.partidas = partidas;
        },
        bloquear: async (id: number) => {
          const p = buscar(id);
          return p ? { ...p } : null;
        },
        actualizar: async (id: number, d: { estado: EstadoProforma; total: number }) => {
          const p = buscar(id)!;
          Object.assign(p, { estado: d.estado, total: d.total, version: p.version + 1 });
          return p.version;
        },
        eliminar: async (id: number) => {
          tx.proformas = tx.proformas.filter((p) => p.id !== id);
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
  modulos: [Modulos.VENTAS],
});

const PARTIDAS = [
  { tipo: 'REPUESTO', productoId: 10, cantidad: 2 },
  { tipo: 'SERVICIO', descripcion: 'Mano de obra', cantidad: 1, costoUnitario: '60' },
];

describe('validarPartidas / totalizar (CU-VEN-01 pasos 4 a 7)', () => {
  it('exige al menos un ítem liquidable (flujo 7.a, MSG-13)', () => {
    expect(() => validarPartidas([])).toThrow(expect.objectContaining({ codigo: 'MSG-13' }));
  });

  it('el servicio necesita descripción y costo; el repuesto, producto', () => {
    expect(() => validarPartidas([{ tipo: 'SERVICIO', cantidad: 1, costoUnitario: 10 }])).toThrow(/descripción/);
    expect(() => validarPartidas([{ tipo: 'SERVICIO', descripcion: 'X', cantidad: 1 }])).toThrow(/costo/);
    expect(() => validarPartidas([{ tipo: 'REPUESTO', cantidad: 1 }])).toThrow(/repuesto/);
  });

  it('rechaza cantidades no enteras, costos con más de dos decimales y repuestos repetidos', () => {
    expect(() => validarPartidas([{ tipo: 'REPUESTO', productoId: 1, cantidad: 1.5 }])).toThrow(/entero/);
    expect(() => validarPartidas([{ tipo: 'REPUESTO', productoId: 1, cantidad: 1, costoUnitario: '1.999' }])).toThrow(
      /dos decimales/,
    );
    expect(() =>
      validarPartidas([
        { tipo: 'REPUESTO', productoId: 1, cantidad: 1 },
        { tipo: 'REPUESTO', productoId: 1, cantidad: 2 },
      ]),
    ).toThrow(/ya está en la proforma/);
  });

  it('desglosa el IGV del total (precios con IGV incluido)', () => {
    expect(totalizar([{ subtotal: 100 }, { subtotal: 18 }])).toEqual({ subtotal: 100, igv: 18, total: 118 });
  });
});

describe('GestionarProformas (ILA-0083, ILA-0085, ILA-0086)', () => {
  let bd: BaseFalsa;
  let caso: GestionarProformas;

  beforeEach(() => {
    bd = new BaseFalsa();
    caso = new GestionarProformas(new UnidadDeTrabajoFalsa(bd));
  });

  const registrar = (extra: Record<string, unknown> = {}) =>
    caso.registrar({ ordenId: 7, items: PARTIDAS, ...extra }, usuario(Rol.VENDEDOR));

  it('registra la proforma Pendiente de la orden con el precio vigente del repuesto', async () => {
    const r = await registrar();
    expect(r).toMatchObject({ codigo: 'LBL-01', estado: EstadoProforma.PENDIENTE, total: 97 }); // 2×18.50 + 60
    expect(bd.proformas[0]).toMatchObject({ ordenId: 7, clienteId: 3 });
    expect(bd.proformas[0].partidas[0]).toMatchObject({ codigo: 'PRD-00010', costoUnitario: 18.5, subtotal: 37 });
  });

  it('respeta el costo unitario ajustado (INP-24)', async () => {
    await registrar({ items: [{ tipo: 'REPUESTO', productoId: 10, cantidad: 2, costoUnitario: '15' }] });
    expect(bd.proformas[0].partidas[0]).toMatchObject({ costoUnitario: 15, subtotal: 30 });
  });

  it('una orden no puede tener dos proformas activas', async () => {
    await registrar();
    await expect(registrar()).rejects.toMatchObject({ codigo: 'PROFORMA-ACTIVA' });
  });

  it('solo presupuesta órdenes Recepcionado o En Proceso', async () => {
    bd.orden.estado = EstadoOrden.FINALIZADO;
    await expect(registrar()).rejects.toMatchObject({ codigo: 'MSG-13' });
  });

  it('proforma solo con cliente: activo, no inactivo (flujo 3.a)', async () => {
    const r = await caso.registrar({ clienteId: 3, items: PARTIDAS }, usuario(Rol.GERENTE));
    expect(bd.proformas[0]).toMatchObject({ id: r.id, ordenId: null, clienteId: 3 });
    await expect(caso.registrar({ clienteId: 4, items: PARTIDAS }, usuario(Rol.GERENTE))).rejects.toMatchObject({
      codigo: 'MSG-13',
    });
  });

  it('aprobar pasa la orden a Por Entregar con trazabilidad (RN-VEN-05)', async () => {
    const { id } = await registrar();
    const r = await caso.actualizar(id, { estado: 'APROBADA', version: 1, items: PARTIDAS }, usuario(Rol.VENDEDOR));

    expect(r).toMatchObject({ estado: EstadoProforma.APROBADA, version: 2, ordenPorEntregar: 'ORD-2026-0007' });
    expect(bd.orden.estado).toBe(EstadoOrden.POR_ENTREGAR);
    expect(bd.historial).toEqual([{ anterior: EstadoOrden.EN_PROCESO, nuevo: EstadoOrden.POR_ENTREGAR }]);
  });

  it('rechazar deja la orden como estaba (flujo 4.a)', async () => {
    const { id } = await registrar();
    await caso.actualizar(id, { estado: 'RECHAZADA', version: 1, items: PARTIDAS }, usuario(Rol.VENDEDOR));
    expect(bd.orden.estado).toBe(EstadoOrden.EN_PROCESO);
    expect(bd.historial).toHaveLength(0);
  });

  it('recalcula el total al editar las partidas', async () => {
    const { id } = await registrar();
    const r = await caso.actualizar(
      id,
      { estado: 'PENDIENTE', version: 1, items: [{ tipo: 'REPUESTO', productoId: 10, cantidad: 4 }] },
      usuario(Rol.VENDEDOR),
    );
    expect(r.total).toBe(74);
    expect(bd.proformas[0].total).toBe(74);
  });

  it('una proforma aprobada o rechazada ya no se edita', async () => {
    const { id } = await registrar();
    await caso.actualizar(id, { estado: 'RECHAZADA', version: 1, items: PARTIDAS }, usuario(Rol.VENDEDOR));
    await expect(
      caso.actualizar(id, { estado: 'PENDIENTE', version: 2, items: PARTIDAS }, usuario(Rol.VENDEDOR)),
    ).rejects.toMatchObject({ codigo: 'MSG-15' });
  });

  it('bloqueo optimista: otra versión pide recargar', async () => {
    const { id } = await registrar();
    await expect(
      caso.actualizar(id, { estado: 'PENDIENTE', version: 5, items: PARTIDAS }, usuario(Rol.VENDEDOR)),
    ).rejects.toMatchObject({ codigo: 'PROFORMA-MODIFICADA' });
  });

  it('una proforma con comprobante no se edita ni se elimina (MSG-16)', async () => {
    const { id } = await registrar();
    bd.proformas[0].facturada = true;
    await expect(
      caso.actualizar(id, { estado: 'PENDIENTE', version: 1, items: PARTIDAS }, usuario(Rol.VENDEDOR)),
    ).rejects.toMatchObject({ codigo: 'MSG-16' });
    await expect(caso.eliminar(id, usuario(Rol.GERENTE))).rejects.toMatchObject({ codigo: 'MSG-16' });
  });

  it('elimina Pendiente o Rechazada, nunca Aprobada (RN-VEN-06), y solo el gerente', async () => {
    const { id } = await registrar();
    await expect(caso.eliminar(id, usuario(Rol.VENDEDOR))).rejects.toBeInstanceOf(ErrorAutorizacion);

    await caso.actualizar(id, { estado: 'APROBADA', version: 1, items: PARTIDAS }, usuario(Rol.VENDEDOR));
    await expect(caso.eliminar(id, usuario(Rol.GERENTE))).rejects.toMatchObject({ codigo: 'MSG-16' });

    bd.proformas[0].estado = EstadoProforma.RECHAZADA;
    await caso.eliminar(id, usuario(Rol.GERENTE));
    expect(bd.proformas).toHaveLength(0);
  });

  it('el mecánico no gestiona proformas', async () => {
    await expect(caso.registrar({ ordenId: 7, items: PARTIDAS }, usuario(Rol.MECANICO))).rejects.toBeInstanceOf(
      ErrorAutorizacion,
    );
  });
});
