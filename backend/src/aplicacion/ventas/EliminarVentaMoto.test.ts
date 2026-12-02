import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion, ErrorConflicto } from '../../dominio/compartido/errores';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { VentaParaEdicion } from '../../dominio/ventas/repositorios';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { EliminarVentaMoto } from './EliminarVentaMoto';

class BaseFalsa {
  ventas: VentaParaEdicion[] = [];
  motos: number[] = [];
  auditoria: EntradaAuditoria[] = [];
  fallarAlEliminarMoto = false;
}

// Imita BEGIN/COMMIT/ROLLBACK: trabaja sobre una copia y la confirma solo si no hay error.
class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { ventas: [...this.bd.ventas], motos: [...this.bd.motos], auditoria: [...this.bd.auditoria] };
    const bd = this.bd;
    const resultado = await trabajo({
      ventasMoto: {
        bloquearParaEdicion: async (id: number) => tx.ventas.find((v) => v.id === id) ?? null,
        eliminar: async (id: number, motoId: number) => {
          tx.ventas = tx.ventas.filter((v) => v.id !== id);
          if (bd.fallarAlEliminarMoto) throw new Error('Conexión perdida');
          tx.motos = tx.motos.filter((m) => m !== motoId);
        },
      },
      auditoria: { registrar: async (e: EntradaAuditoria) => void tx.auditoria.push(e) },
    } as unknown as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const gerente: UsuarioAutenticado = { id: 1, usuario: 'g', nombreCompleto: 'Gerente', rol: Rol.GERENTE, modulos: [Modulos.VENTAS] };
const vendedor: UsuarioAutenticado = { ...gerente, id: 2, rol: Rol.VENDEDOR };

const venta = (extra: Partial<VentaParaEdicion> = {}): VentaParaEdicion => ({
  id: 5,
  nroVenta: 'VM-2026-0005',
  estado: 'CON_CLIENTE' as VentaParaEdicion['estado'],
  version: 1,
  motoId: 9,
  tieneComprobante: false,
  marca: 'Honda',
  modelo: 'CB190R',
  ...extra,
});

describe('ILA-0015 Eliminar venta de moto', () => {
  let bd: BaseFalsa;
  let caso: EliminarVentaMoto;

  beforeEach(() => {
    bd = new BaseFalsa();
    bd.ventas = [venta()];
    bd.motos = [9];
    caso = new EliminarVentaMoto(new UnidadDeTrabajoFalsa(bd));
  });

  it('elimina venta y moto juntas, audita y responde MSG-53', async () => {
    const r = await caso.ejecutar(5, gerente);
    expect(r.codigo).toBe('MSG-53');
    expect(r.mensaje).toBe('La venta y la moto asociada han sido eliminadas exitosamente del sistema. Esta acción no puede revertirse.');
    expect(bd.ventas).toHaveLength(0);
    expect(bd.motos).toHaveLength(0);
    expect(bd.auditoria[0]).toMatchObject({ usuarioId: 1, accion: 'ELIMINAR_VENTA_MOTO', entidadId: 5 });
  });

  it('MSG-51 si tiene comprobante y no elimina nada', async () => {
    bd.ventas = [venta({ tieneComprobante: true })];
    const error = await caso.ejecutar(5, gerente).catch((e) => e);
    expect(error).toBeInstanceOf(ErrorConflicto);
    expect(error.codigo).toBe('MSG-51');
    expect(error.message).toBe(
      'No es posible eliminar esta venta porque cuenta con un comprobante definitivo emitido. Esta operación está restringida para preservar la trazabilidad de la transacción comercial.',
    );
    expect(bd.ventas).toHaveLength(1);
    expect(bd.motos).toEqual([9]);
  });

  it('MSG-51 también si el estado ya es COMPROBANTE_EMITIDO', async () => {
    bd.ventas = [venta({ estado: 'COMPROBANTE_EMITIDO' as VentaParaEdicion['estado'] })];
    await expect(caso.ejecutar(5, gerente)).rejects.toMatchObject({ codigo: 'MSG-51' });
  });

  it('si falla el borrado de la moto, la venta tampoco se elimina', async () => {
    bd.fallarAlEliminarMoto = true;
    await expect(caso.ejecutar(5, gerente)).rejects.toThrow('Conexión perdida');
    expect(bd.ventas).toHaveLength(1);
    expect(bd.motos).toEqual([9]);
    expect(bd.auditoria).toHaveLength(0);
  });

  it('solo el Gerente puede eliminar', async () => {
    await expect(caso.ejecutar(5, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    await expect(caso.ejecutar(5, undefined)).rejects.toBeInstanceOf(ErrorAutorizacion);
    expect(bd.ventas).toHaveLength(1);
  });

  it('verificar devuelve LBL-04 sin modificar nada (paso 8)', async () => {
    const r = await caso.verificar(5, gerente);
    expect(r.advertencia).toBe(
      '¿Está seguro de que desea eliminar la venta N.° VM-2026-0005 (Moto: Honda CB190R)? Esta acción eliminará también el registro de la moto asociada en Tab_moto. Esta operación no puede revertirse.',
    );
    expect(bd.ventas).toHaveLength(1);
  });

  it('verificar responde MSG-51 sin abrir la confirmación (paso 7)', async () => {
    bd.ventas = [venta({ tieneComprobante: true })];
    await expect(caso.verificar(5, gerente)).rejects.toMatchObject({ codigo: 'MSG-51' });
  });
});
