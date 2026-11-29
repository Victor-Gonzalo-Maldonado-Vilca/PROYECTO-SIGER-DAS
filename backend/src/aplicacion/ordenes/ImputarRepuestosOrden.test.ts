import { beforeEach, describe, expect, it } from 'vitest';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type { NuevoMovimiento, RepositorioInventario } from '../../dominio/inventario/repositorios';
import { EstadoOrden } from '../../dominio/ordenes/OrdenServicio';
import type { RepositorioOrdenesServicio, RepositorioRepuestosOrden } from '../../dominio/ordenes/repositorios';
import { validarItemsImputacion } from '../../dominio/ordenes/RepuestosOrden';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { ImputarRepuestosOrden } from './ImputarRepuestosOrden';

/** Base falsa: los cambios solo se confirman si el caso de uso termina sin error (ROLLBACK). */
class BaseFalsa {
  orden = { id: 1, nroOrden: 'ORD-2026-0001', estado: EstadoOrden.EN_PROCESO };
  productos = [
    { id: 10, codigo: 'PRD-00010', nombre: 'Bujía', stockActual: 5, umbral: 2 as number | null, precioVenta: 18.5 },
    { id: 20, codigo: 'PRD-00020', nombre: 'Aceite', stockActual: 3, umbral: null as number | null, precioVenta: 52 },
  ];
  detalle: Array<{ productoId: number; cantidad: number; precioUnitario: number }> = [];
  movimientos: NuevoMovimiento[] = [];
  bloqueos: number[] = [];
}

class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx: BaseFalsa = structuredClone(this.bd);
    const ordenes = {
      bloquearParaEdicion: async (id: number) =>
        id === tx.orden.id ? { ...tx.orden, version: 1, clienteId: 1, motoId: 1 } : null,
    } as unknown as RepositorioOrdenesServicio;
    const inventario = {
      bloquearProducto: async (id: number) => {
        tx.bloqueos.push(id);
        const p = tx.productos.find((x) => x.id === id);
        return p ? { ...p } : null;
      },
      fijarStock: async (id: number, s: number) => {
        tx.productos.find((x) => x.id === id)!.stockActual = s;
      },
      registrarMovimiento: async (m: NuevoMovimiento) => tx.movimientos.push(m),
    } as unknown as RepositorioInventario;
    const repuestosOrden: RepositorioRepuestosOrden = {
      imputar: async (d) => {
        const previo = tx.detalle.find((x) => x.productoId === d.productoId);
        if (previo) previo.cantidad += d.cantidad;
        else tx.detalle.push({ productoId: d.productoId, cantidad: d.cantidad, precioUnitario: d.precioUnitario });
        const fila = tx.detalle.find((x) => x.productoId === d.productoId)!;
        return { cantidadTotal: fila.cantidad, precioUnitario: fila.precioUnitario };
      },
    };
    const resultado = await trabajo({
      ordenes,
      inventario,
      repuestosOrden,
      auditoria: { registrar: async () => undefined },
    } as unknown as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const usuario = (rol: Rol, modulos = [Modulos.ORDENES_SERVICIO]): UsuarioAutenticado => ({
  id: 7,
  usuario: rol.toLowerCase(),
  nombreCompleto: rol,
  rol,
  modulos,
});

describe('validarItemsImputacion (CU-TAL-05 pasos 3 a 5)', () => {
  it('exige al menos un repuesto', () => {
    expect(() => validarItemsImputacion([])).toThrow(/al menos un repuesto/);
    expect(() => validarItemsImputacion(undefined)).toThrow(/al menos un repuesto/);
  });

  it('rechaza cantidades que no son enteros positivos (MSG-163)', () => {
    for (const cantidad of [0, -1, 1.5, 'abc', '']) {
      expect(() => validarItemsImputacion([{ productoId: 1, cantidad }])).toThrow(
        expect.objectContaining({ codigo: 'MSG-163' }),
      );
    }
  });

  it('rechaza el mismo repuesto dos veces en la grilla (flujo 5.a)', () => {
    expect(() =>
      validarItemsImputacion([
        { productoId: 1, cantidad: 1 },
        { productoId: 1, cantidad: 2 },
      ]),
    ).toThrow(expect.objectContaining({ codigo: 'REPUESTO-DUPLICADO', campo: 'producto-1' }));
  });

  it('acepta cantidades como texto del formulario', () => {
    expect(validarItemsImputacion([{ productoId: '3', cantidad: '4' }])).toEqual([{ productoId: 3, cantidad: 4 }]);
  });
});

describe('ImputarRepuestosOrden (ILA-0005 / CU-TAL-05 + CU-TAL-09)', () => {
  let bd: BaseFalsa;
  let caso: ImputarRepuestosOrden;

  beforeEach(() => {
    bd = new BaseFalsa();
    caso = new ImputarRepuestosOrden(new UnidadDeTrabajoFalsa(bd));
  });

  it('descuenta el stock, registra la salida vinculada a la orden y graba el detalle', async () => {
    const r = await caso.ejecutar(
      1,
      { items: [{ productoId: 20, cantidad: 2 }, { productoId: 10, cantidad: 3 }] },
      usuario(Rol.MECANICO),
    );

    expect(r.codigo).toBe('LBL-01');
    expect(r.items.map((i) => [i.productoId, i.cantidad, i.subtotal])).toEqual([
      [20, 2, 104],
      [10, 3, 55.5],
    ]);
    expect(r.total).toBe(159.5);
    expect(bd.productos.map((p) => p.stockActual)).toEqual([2, 1]);
    expect(bd.movimientos).toHaveLength(2);
    expect(bd.movimientos.every((m) => m.tipo === 'SALIDA' && m.ordenId === 1)).toBe(true);
    expect(bd.detalle).toHaveLength(2);
    // Los productos se bloquean en orden de id (evita interbloqueos)
    expect(bd.bloqueos).toEqual([10, 20]);
  });

  it('avisa MSG-170 cuando el repuesto queda en su stock mínimo', async () => {
    const r = await caso.ejecutar(1, { items: [{ productoId: 10, cantidad: 3 }] }, usuario(Rol.GERENTE));
    expect(r.alertas).toEqual([expect.objectContaining({ codigo: 'MSG-170' })]);
  });

  it('con stock insuficiente en un repuesto no guarda ninguno (flujo 6.a, RN-TAL-19)', async () => {
    await expect(
      caso.ejecutar(
        1,
        { items: [{ productoId: 10, cantidad: 1 }, { productoId: 20, cantidad: 4 }] },
        usuario(Rol.MECANICO),
      ),
    ).rejects.toMatchObject({ codigo: 'STOCK-INSUFICIENTE', campo: 'producto-20' });

    expect(bd.productos.map((p) => p.stockActual)).toEqual([5, 3]);
    expect(bd.movimientos).toHaveLength(0);
    expect(bd.detalle).toHaveLength(0);
  });

  it('suma la cantidad si el repuesto ya estaba en la orden y conserva su precio', async () => {
    await caso.ejecutar(1, { items: [{ productoId: 10, cantidad: 1 }] }, usuario(Rol.MECANICO));
    bd.productos[0].precioVenta = 99; // cambio de precio posterior
    const r = await caso.ejecutar(1, { items: [{ productoId: 10, cantidad: 2 }] }, usuario(Rol.MECANICO));

    expect(r.items[0]).toMatchObject({ cantidad: 2, cantidadEnOrden: 3, precioUnitario: 18.5, subtotal: 37 });
    expect(bd.detalle).toEqual([{ productoId: 10, cantidad: 3, precioUnitario: 18.5 }]);
  });

  it.each([EstadoOrden.POR_ENTREGAR, EstadoOrden.FINALIZADO, EstadoOrden.ENTREGADO, EstadoOrden.CANCELADO])(
    'rechaza órdenes en estado %s (RN-TAL-10, flujo 2.a)',
    async (estado) => {
      bd.orden.estado = estado;
      await expect(
        caso.ejecutar(1, { items: [{ productoId: 10, cantidad: 1 }] }, usuario(Rol.GERENTE)),
      ).rejects.toMatchObject({ codigo: 'ORDEN-NO-ADMITE-REPUESTOS' });
      expect(bd.productos[0].stockActual).toBe(5);
    },
  );

  it('acepta órdenes Recepcionado', async () => {
    bd.orden.estado = EstadoOrden.RECEPCIONADO;
    const r = await caso.ejecutar(1, { items: [{ productoId: 10, cantidad: 1 }] }, usuario(Rol.GERENTE));
    expect(r.estado).toBe(EstadoOrden.RECEPCIONADO);
  });

  it('rechaza una orden inexistente', async () => {
    await expect(
      caso.ejecutar(99, { items: [{ productoId: 10, cantidad: 1 }] }, usuario(Rol.GERENTE)),
    ).rejects.toMatchObject({ codigo: 'NO-ENCONTRADO' });
  });

  it('solo el gerente y el mecánico pueden imputar repuestos', async () => {
    await expect(
      caso.ejecutar(1, { items: [{ productoId: 10, cantidad: 1 }] }, usuario(Rol.VENDEDOR)),
    ).rejects.toBeInstanceOf(ErrorAutorizacion);
    await expect(
      caso.ejecutar(1, { items: [{ productoId: 10, cantidad: 1 }] }, usuario(Rol.MECANICO, [Modulos.INVENTARIO])),
    ).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});
