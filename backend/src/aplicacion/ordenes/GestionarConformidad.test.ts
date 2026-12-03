import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { validarRangoFechas } from '../../dominio/ordenes/ConformidadServicio';
import { EstadoOrden } from '../../dominio/ordenes/OrdenServicio';
import type { ConformidadBloqueada } from '../../dominio/ordenes/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { GestionarConformidad } from './GestionarConformidad';

interface Estado {
  cs: Array<ConformidadBloqueada & { kilometraje: number; observaciones: string | null }>;
  estadosOrden: Record<number, EstadoOrden>;
  historial: Array<{ ordenId: number; anterior: EstadoOrden | null; nuevo: EstadoOrden }>;
  auditoria: EntradaAuditoria[];
  fallarAlAuditar: boolean;
}

// Imita BEGIN/COMMIT/ROLLBACK: trabaja sobre una copia y la confirma solo si no hay error.
class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: Estado) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx: Estado = {
      cs: this.bd.cs.map((c) => ({ ...c })),
      estadosOrden: { ...this.bd.estadosOrden },
      historial: [...this.bd.historial],
      auditoria: [...this.bd.auditoria],
      fallarAlAuditar: this.bd.fallarAlAuditar,
    };
    const resultado = await trabajo({
      conformidades: {
        bloquear: async (id: number) => {
          const c = tx.cs.find((x) => x.id === id);
          return c ? { ...c, estadoOrden: tx.estadosOrden[c.ordenId] } : null;
        },
        actualizar: async (id: number, d: { kilometraje: number; observaciones: string | null }) => {
          const c = tx.cs.find((x) => x.id === id)!;
          Object.assign(c, d, { version: c.version + 1 });
          return c.version;
        },
        eliminar: async (id: number) => void (tx.cs = tx.cs.filter((x) => x.id !== id)),
      },
      ordenes: { cambiarEstado: async (id: number, e: EstadoOrden) => void (tx.estadosOrden[id] = e) },
      historialOrden: { registrar: async (h: Estado['historial'][number]) => void tx.historial.push(h) },
      auditoria: {
        registrar: async (e: EntradaAuditoria) => {
          if (tx.fallarAlAuditar) throw new Error('Conexión perdida');
          tx.auditoria.push(e);
        },
      },
    } as unknown as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const usuario: UsuarioAutenticado = { id: 3, usuario: 'm', nombreCompleto: 'Mecánico', rol: Rol.MECANICO, modulos: [Modulos.ORDENES_SERVICIO] };

describe('ILA-0077 / ILA-0078 Conformidad de servicio', () => {
  let bd: Estado;
  let caso: GestionarConformidad;

  beforeEach(() => {
    bd = {
      cs: [{ id: 1, nroConformidad: 'CS-2026-0001', version: 1, ordenId: 7, nroOrden: 'ORD-2026-0007', estadoOrden: EstadoOrden.FINALIZADO, comprobanteId: null, kilometraje: 1000, observaciones: null }],
      estadosOrden: { 7: EstadoOrden.FINALIZADO },
      historial: [],
      auditoria: [],
      fallarAlAuditar: false,
    };
    caso = new GestionarConformidad(new UnidadDeTrabajoFalsa(bd));
  });

  describe('actualizar', () => {
    it('corrige kilometraje y observaciones, sube la versión y audita', async () => {
      const r = await caso.actualizar(1, { version: 1, kilometraje: '1250', observaciones: ' cambio de aceite ' }, usuario);
      expect(r.version).toBe(2);
      expect(bd.cs[0]).toMatchObject({ kilometraje: 1250, observaciones: 'cambio de aceite', version: 2 });
      expect(bd.auditoria[0]).toMatchObject({ accion: 'ACTUALIZAR_CONFORMIDAD', entidadId: 1 });
    });

    it('MSG-07 si falta el kilometraje o es inválido', async () => {
      await expect(caso.actualizar(1, { version: 1, kilometraje: '' }, usuario)).rejects.toMatchObject({ codigo: 'MSG-07', campo: 'kilometraje' });
      await expect(caso.actualizar(1, { version: 1, kilometraje: -5 }, usuario)).rejects.toMatchObject({ codigo: 'MSG-07' });
      expect(bd.cs[0].kilometraje).toBe(1000);
    });

    it('MSG-07 si otro usuario cambió la conformidad (bloqueo optimista)', async () => {
      bd.cs[0].version = 2;
      await expect(caso.actualizar(1, { version: 1, kilometraje: 1100 }, usuario)).rejects.toMatchObject({ codigo: 'MSG-07' });
      expect(bd.cs[0].kilometraje).toBe(1000);
    });

    it('MSG-07 si la conformidad no existe', async () => {
      await expect(caso.actualizar(9, { version: 1, kilometraje: 1 }, usuario)).rejects.toMatchObject({ codigo: 'MSG-07' });
    });

    it('si falla la auditoría no queda ningún cambio', async () => {
      bd.fallarAlAuditar = true;
      await expect(caso.actualizar(1, { version: 1, kilometraje: 1100 }, usuario)).rejects.toThrow('Conexión perdida');
      expect(bd.cs[0]).toMatchObject({ kilometraje: 1000, version: 1 });
    });
  });

  describe('eliminar', () => {
    it('elimina la conformidad y devuelve la orden a Por entregar con su trazabilidad', async () => {
      const r = await caso.eliminar(1, usuario);
      expect(r.nroConformidad).toBe('CS-2026-0001');
      expect(bd.cs).toHaveLength(0);
      expect(bd.estadosOrden[7]).toBe(EstadoOrden.POR_ENTREGAR);
      expect(bd.historial).toEqual([{ ordenId: 7, anterior: EstadoOrden.FINALIZADO, nuevo: EstadoOrden.POR_ENTREGAR, usuarioId: 3 }]);
      expect(bd.auditoria[0]).toMatchObject({ accion: 'ELIMINAR_CONFORMIDAD' });
    });

    it('MSG-08 si la orden ya tiene comprobante vinculado', async () => {
      bd.cs[0].comprobanteId = 5;
      await expect(caso.eliminar(1, usuario)).rejects.toMatchObject({ codigo: 'MSG-08' });
      expect(bd.cs).toHaveLength(1);
      expect(bd.estadosOrden[7]).toBe(EstadoOrden.FINALIZADO);
    });

    it('MSG-08 si la orden ya fue entregada', async () => {
      bd.estadosOrden[7] = EstadoOrden.ENTREGADO;
      await expect(caso.eliminar(1, usuario)).rejects.toMatchObject({ codigo: 'MSG-08' });
      expect(bd.cs).toHaveLength(1);
    });

    it('MSG-08 si la conformidad no existe', async () => {
      await expect(caso.eliminar(9, usuario)).rejects.toMatchObject({ codigo: 'MSG-08' });
    });

    it('un error en la transacción deja la conformidad y la orden intactas', async () => {
      bd.fallarAlAuditar = true;
      await expect(caso.eliminar(1, usuario)).rejects.toThrow('Conexión perdida');
      expect(bd.cs).toHaveLength(1);
      expect(bd.estadosOrden[7]).toBe(EstadoOrden.FINALIZADO);
      expect(bd.historial).toHaveLength(0);
    });

    it('verificarEliminacion arma LBL-04 o bloquea con MSG-08', async () => {
      expect((await caso.verificarEliminacion(1, usuario)).advertencia).toContain('CS-2026-0001');
      bd.cs[0].comprobanteId = 5;
      await expect(caso.verificarEliminacion(1, usuario)).rejects.toMatchObject({ codigo: 'MSG-08' });
    });
  });
});

describe('ILA-0076 rango de fechas', () => {
  it('acepta rangos vacíos, parciales y coherentes', () => {
    expect(validarRangoFechas(undefined, '')).toEqual({ desde: null, hasta: null });
    expect(validarRangoFechas('2026-01-01', undefined)).toEqual({ desde: '2026-01-01', hasta: null });
    expect(validarRangoFechas('2026-01-01', '2026-01-01')).toEqual({ desde: '2026-01-01', hasta: '2026-01-01' });
  });

  it('rechaza inicio posterior al fin y fechas inválidas', () => {
    expect(() => validarRangoFechas('2026-02-01', '2026-01-01')).toThrow('posterior');
    expect(() => validarRangoFechas('01/02/2026', undefined)).toThrow('fecha válida');
    expect(() => validarRangoFechas('2026-13-45', undefined)).toThrow('fecha válida');
  });
});
