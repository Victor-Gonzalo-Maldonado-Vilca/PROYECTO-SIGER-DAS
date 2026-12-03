import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { EstadoOrden } from '../../dominio/ordenes/OrdenServicio';
import type { OrdenParaEliminacion } from '../../dominio/ordenes/EliminacionOrden';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { EliminarOrdenServicio } from './EliminarOrdenServicio';

class BaseFalsa {
  ordenes: OrdenParaEliminacion[] = [];
  auditoria: EntradaAuditoria[] = [];
  fallarAlAuditar = false;
}

// Imita BEGIN/COMMIT/ROLLBACK: trabaja sobre una copia y la confirma solo si no hay error.
class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { ordenes: [...this.bd.ordenes], auditoria: [...this.bd.auditoria] };
    const resultado = await trabajo({
      ordenes: {
        bloquearParaEliminacion: async (id: number) => tx.ordenes.find((o) => o.id === id) ?? null,
        eliminar: async (id: number) => void (tx.ordenes = tx.ordenes.filter((o) => o.id !== id)),
      },
      auditoria: {
        registrar: async (e: EntradaAuditoria) => {
          if (this.bd.fallarAlAuditar) throw new Error('Conexión perdida');
          tx.auditoria.push(e);
        },
      },
    } as unknown as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const usuario: UsuarioAutenticado = { id: 3, usuario: 'm', nombreCompleto: 'Mecánico', rol: Rol.MECANICO, modulos: [Modulos.ORDENES_SERVICIO] };
const sinPermiso: UsuarioAutenticado = { ...usuario, modulos: [] };

const orden = (extra: Partial<OrdenParaEliminacion> = {}): OrdenParaEliminacion => ({
  id: 7,
  nroOrden: 'ORD-2026-0007',
  estado: EstadoOrden.RECEPCIONADO,
  cliente: 'Ana Pérez',
  placa: '1234-AB',
  conformidades: 0,
  repuestos: 0,
  proformas: 0,
  comprobanteId: null,
  ...extra,
});

describe('ILA-0004 Eliminar orden de servicio', () => {
  let bd: BaseFalsa;
  let caso: EliminarOrdenServicio;

  beforeEach(() => {
    bd = new BaseFalsa();
    bd.ordenes = [orden()];
    caso = new EliminarOrdenServicio(new UnidadDeTrabajoFalsa(bd));
  });

  it('elimina una orden Recepcionado y audita el motivo', async () => {
    const r = await caso.ejecutar(7, { motivo: 'ERROR_DE_REGISTRO', observaciones: ' duplicada por error ' }, usuario);
    expect(r.nroOrden).toBe('ORD-2026-0007');
    expect(bd.ordenes).toHaveLength(0);
    expect(bd.auditoria[0]).toMatchObject({ accion: 'ELIMINAR_ORDEN_SERVICIO', motivo: 'Error de registro', usuarioId: 3 });
    expect(bd.auditoria[0].detalle).toMatchObject({ observaciones: 'duplicada por error' });
  });

  it('MSG-31 si la orden ya no existe', async () => {
    await expect(caso.ejecutar(99, { motivo: 'OTRO' }, usuario)).rejects.toMatchObject({
      codigo: 'MSG-31',
      message: 'Orden de Servicio no encontrada',
    });
  });

  it.each([undefined, '', 'INVENTADO'])('MSG-32 si el motivo es %s y deja la orden', async (motivo) => {
    await expect(caso.ejecutar(7, { motivo }, usuario)).rejects.toMatchObject({
      codigo: 'MSG-32',
      message: 'Motivo de Eliminación no seleccionado',
    });
    expect(bd.ordenes).toHaveLength(1);
    expect(bd.auditoria).toHaveLength(0);
  });

  it.each([EstadoOrden.EN_PROCESO, EstadoOrden.POR_ENTREGAR, EstadoOrden.FINALIZADO, EstadoOrden.ENTREGADO])(
    'MSG-33 si la orden está %s',
    async (estado) => {
      bd.ordenes = [orden({ estado })];
      await expect(caso.ejecutar(7, { motivo: 'OTRO' }, usuario)).rejects.toMatchObject({ codigo: 'MSG-33' });
      expect(bd.ordenes).toHaveLength(1);
    },
  );

  it.each([{ conformidades: 1 }, { repuestos: 2 }, { proformas: 1 }, { comprobanteId: 4 }])(
    'MSG-34 si la orden tiene movimientos (%o)',
    async (extra) => {
      bd.ordenes = [orden(extra)];
      await expect(caso.ejecutar(7, { motivo: 'OTRO' }, usuario)).rejects.toMatchObject({
        codigo: 'MSG-34',
        message: 'Orden con Firmas o Movimientos Asociados',
      });
      expect(bd.ordenes).toHaveLength(1);
    },
  );

  it('si falla la auditoría la orden no se elimina', async () => {
    bd.fallarAlAuditar = true;
    await expect(caso.ejecutar(7, { motivo: 'OTRO' }, usuario)).rejects.toThrow('Conexión perdida');
    expect(bd.ordenes).toHaveLength(1);
  });

  it('verificar devuelve LBL-03, LBL-04 y los motivos de SEL-03', async () => {
    const r = await caso.verificar(7, usuario);
    expect(r.resumen).toContain('Ana Pérez');
    expect(r.advertencia).toContain('ORD-2026-0007');
    expect(r.motivos.map((m) => m.codigo)).toContain('REGISTRO_DUPLICADO');
  });

  it('verificar también bloquea con MSG-33 antes de pedir confirmación', async () => {
    bd.ordenes = [orden({ estado: EstadoOrden.EN_PROCESO })];
    await expect(caso.verificar(7, usuario)).rejects.toMatchObject({ codigo: 'MSG-33' });
  });

  it('exige permiso sobre el módulo', async () => {
    await expect(caso.ejecutar(7, { motivo: 'OTRO' }, sinPermiso)).rejects.toThrow();
    expect(bd.ordenes).toHaveLength(1);
  });
});
