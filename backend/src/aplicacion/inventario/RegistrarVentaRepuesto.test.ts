import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion, ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import type { ProductoStock, RepositorioInventario } from '../../dominio/inventario/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { NuevaVentaRepuesto } from '../../dominio/ventas/VentaRepuesto';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { RegistrarVentaRepuesto } from './RegistrarVentaRepuesto';

class BaseFalsa {
  productos: ProductoStock[] = [
    { id: 1, codigo: 'PRD-00001', nombre: 'Pastillas de freno', stockActual: 10, umbral: 3, precioVenta: 25.5 },
    { id: 2, codigo: 'PRD-00002', nombre: 'Cadena 428', stockActual: 2, umbral: null, precioVenta: 40 },
  ];
  ventas: NuevaVentaRepuesto[] = [];
  movimientos: Array<{ productoId: number; tipo: string; cantidad: number }> = [];
  auditoria: EntradaAuditoria[] = [];
  clientesActivos = [7];
}

// Confirma los cambios solo si el caso de uso termina sin error (COMMIT/ROLLBACK).
class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = {
      productos: this.bd.productos.map((p) => ({ ...p })),
      ventas: [...this.bd.ventas],
      movimientos: [...this.bd.movimientos],
      auditoria: [...this.bd.auditoria],
    };
    const inventario: Partial<RepositorioInventario> = {
      obtenerDestinatario: async (_tipo, id) => (this.bd.clientesActivos.includes(id) ? 'Cliente Demo' : null),
      bloquearProducto: async (id) => {
        const p = tx.productos.find((x) => x.id === id);
        return p ? { ...p } : null;
      },
      fijarStock: async (id, stock) => void (tx.productos.find((x) => x.id === id)!.stockActual = stock),
      hayAlertaActiva: async () => false,
      generarAlerta: async () => undefined,
      resolverAlerta: async () => undefined,
      registrarMovimiento: async (m) => {
        tx.movimientos.push({ productoId: m.productoId, tipo: m.tipo, cantidad: m.cantidad });
        return tx.movimientos.length;
      },
    };
    const resultado = await trabajo({
      inventario: inventario as RepositorioInventario,
      ventasRepuesto: {
        registrar: async (v: NuevaVentaRepuesto) => {
          tx.ventas.push(v);
          return { id: tx.ventas.length, nroVenta: 'VR-2026-0001', fecha: new Date() };
        },
      },
      auditoria: { registrar: async (e: EntradaAuditoria) => void tx.auditoria.push(e) },
    } as unknown as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const usuario = (rol: Rol, modulos: UsuarioAutenticado['modulos']): UsuarioAutenticado => ({
  id: 1,
  usuario: rol.toLowerCase(),
  nombreCompleto: rol,
  rol,
  modulos,
});
const vendedor = usuario(Rol.VENDEDOR, [Modulos.INVENTARIO]);
const mecanico = usuario(Rol.MECANICO, [Modulos.INVENTARIO]);

let bd: BaseFalsa;
let caso: RegistrarVentaRepuesto;
beforeEach(() => {
  bd = new BaseFalsa();
  caso = new RegistrarVentaRepuesto(new UnidadDeTrabajoFalsa(bd));
});

describe('Venta de repuestos (D4)', () => {
  it('descuenta stock, guarda la venta con precios vigentes y audita en la misma transacción', async () => {
    const r = await caso.ejecutar({ clienteId: 7, items: [{ productoId: 1, cantidad: 2 }, { productoId: 2, cantidad: 1 }] }, vendedor);
    expect(r.total).toBe(91);
    expect(r.nroVenta).toBe('VR-2026-0001');
    expect(bd.productos.map((p) => p.stockActual)).toEqual([8, 1]);
    expect(bd.movimientos).toHaveLength(2);
    expect(bd.ventas[0].detalle[0]).toMatchObject({ descripcion: 'Pastillas de freno', precioUnitario: 25.5, subtotal: 51 });
    expect(bd.auditoria[0].accion).toBe('REGISTRAR_VENTA_REPUESTO');
  });

  it('stock insuficiente: nada cambia, ni siquiera las líneas anteriores', async () => {
    await expect(
      caso.ejecutar({ clienteId: 7, items: [{ productoId: 1, cantidad: 2 }, { productoId: 2, cantidad: 5 }] }, vendedor),
    ).rejects.toBeInstanceOf(ErrorConflicto);
    expect(bd.productos.map((p) => p.stockActual)).toEqual([10, 2]);
    expect(bd.ventas).toHaveLength(0);
    expect(bd.movimientos).toHaveLength(0);
  });

  it('cliente inexistente o inactivo', async () => {
    await expect(caso.ejecutar({ clienteId: 99, items: [{ productoId: 1, cantidad: 1 }] }, vendedor)).rejects.toBeInstanceOf(ErrorDominio);
    expect(bd.ventas).toHaveLength(0);
  });

  it.each([
    [{ clienteId: 7, items: [] }],
    [{ clienteId: 7, items: [{ productoId: 1, cantidad: 0 }] }],
    [{ clienteId: 7, items: [{ productoId: 1, cantidad: 1 }, { productoId: 1, cantidad: 1 }] }],
    [{ items: [{ productoId: 1, cantidad: 1 }] }],
  ])('entrada inválida', async (entrada) => {
    await expect(caso.ejecutar(entrada, vendedor)).rejects.toBeInstanceOf(ErrorDominio);
  });

  it('el mecánico no vende repuestos', async () => {
    await expect(caso.ejecutar({ clienteId: 7, items: [{ productoId: 1, cantidad: 1 }] }, mecanico)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});
