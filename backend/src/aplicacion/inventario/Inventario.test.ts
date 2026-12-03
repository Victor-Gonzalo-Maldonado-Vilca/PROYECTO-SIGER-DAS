import { beforeEach, describe, expect, it } from 'vitest';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type { Categoria } from '../../dominio/inventario/Inventario';
import type { NuevoMovimiento, RepositorioInventario } from '../../dominio/inventario/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { GestionarCategorias } from './GestionarCategorias';
import { RegistrarMovimientos } from './RegistrarMovimientos';

/** Base falsa: la unidad de trabajo solo confirma si el caso de uso termina sin error. */
interface ProductoFalso {
  id: number;
  codigo: string;
  nombre: string;
  categoriaId: number;
  codigoBarras: string | null;
  stockActual: number;
}
class BaseFalsa {
  categorias: Categoria[] = [];
  productos: ProductoFalso[] = [];
  umbrales: Record<number, number> = {};
  movimientos: NuevoMovimiento[] = [];
}

class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx: BaseFalsa = structuredClone(this.bd);
    const categoria = (id: number) => tx.categorias.find((c) => c.id === id) ?? null;
    const inventario: RepositorioInventario = {
      existeNombreCategoria: async (n, excluir) =>
        tx.categorias.some((c) => c.nombre.toLowerCase() === n.toLowerCase() && c.id !== excluir),
      registrarCategoria: async (d) => {
        const id = tx.categorias.length + 1;
        tx.categorias.push({ ...d, id, version: 1 });
        return id;
      },
      bloquearCategoria: async (id) => categoria(id),
      obtenerCategoria: async (id) => categoria(id),
      actualizarCategoria: async (id, d) => {
        const c = categoria(id)!;
        Object.assign(c, d, { version: c.version + 1 });
        return c.version;
      },
      contarProductosDeCategoria: async (id) => tx.productos.filter((p) => p.categoriaId === id).length,
      eliminarCategoria: async (id) => {
        tx.categorias = tx.categorias.filter((c) => c.id !== id);
      },
      existeCodigoBarras: async (c) => tx.productos.some((p) => p.codigoBarras === c),
      registrarProducto: async (d) => {
        const id = tx.productos.length + 1;
        const codigo = `PRD-${String(id).padStart(5, '0')}`;
        tx.productos.push({ id, codigo, nombre: d.nombre, categoriaId: d.categoriaId, codigoBarras: d.codigoBarras, stockActual: 0 });
        return { id, codigo };
      },
      configurarUmbral: async (id, u) => {
        tx.umbrales[id] = u;
      },
      bloquearProducto: async (id) => {
        const p = tx.productos.find((x) => x.id === id);
        return p ? { id, codigo: p.codigo, nombre: p.nombre, stockActual: p.stockActual, umbral: tx.umbrales[id] ?? null } : null;
      },
      fijarStock: async (id, s) => {
        tx.productos.find((x) => x.id === id)!.stockActual = s;
      },
      hayAlertaActiva: async () => false,
      generarAlerta: async () => undefined,
      resolverAlerta: async () => undefined,
      registrarMovimiento: async (m) => tx.movimientos.push(m),
      obtenerDestinatario: async (tipo, id) => (tipo === 'MECANICO' && id === 3 ? 'Mecánico de prueba' : null),
    };
    const resultado = await trabajo({
      inventario,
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
  modulos: [Modulos.INVENTARIO],
});
const gerente = usuario(Rol.GERENTE);
const vendedor = usuario(Rol.VENDEDOR);
const mecanico = usuario(Rol.MECANICO);

let bd: BaseFalsa;
let uow: UnidadDeTrabajoFalsa;
const frenos = { nombre: 'Frenos', tipo: 'REPUESTOS', subcategoria: 'REPUESTO' };
const pastillas = { esNuevo: true, nombre: 'Pastillas', categoriaId: 1, stockMinimo: '4', codigoBarras: '7750001', cantidad: '10' };

beforeEach(() => {
  bd = new BaseFalsa();
  uow = new UnidadDeTrabajoFalsa(bd);
});

describe('Categorías (CU-INV-01 a CU-INV-03)', () => {
  it('solo el administrador registra; los nombres no se repiten (MSG-106)', async () => {
    const gestor = new GestionarCategorias(uow);
    await expect(gestor.registrar(frenos, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    await gestor.registrar(frenos, gerente);
    await expect(gestor.registrar({ ...frenos, nombre: 'FRENOS' }, gerente)).rejects.toMatchObject({ codigo: 'MSG-106' });
    expect(bd.categorias).toHaveLength(1);
  });

  it('no elimina una categoría con productos (RN-INV-04) y sí una vacía', async () => {
    const gestor = new GestionarCategorias(uow);
    await gestor.registrar(frenos, gerente);
    await gestor.registrar({ nombre: 'Afinamiento', tipo: 'SERVICIOS_TALLER' }, gerente);
    await new RegistrarMovimientos(uow).entrada(pastillas, gerente);
    await expect(gestor.eliminar(1, gerente)).rejects.toMatchObject({ codigo: 'CATEGORIA-CON-PRODUCTOS' });
    await gestor.eliminar(2, gerente);
    expect(bd.categorias.map((c) => c.nombre)).toEqual(['Frenos']);
  });

  it('no cambia a Motos una categoría que tiene repuestos', async () => {
    const gestor = new GestionarCategorias(uow);
    await gestor.registrar(frenos, gerente);
    await new RegistrarMovimientos(uow).entrada(pastillas, gerente);
    await expect(gestor.actualizar(1, { nombre: 'Frenos', tipo: 'MOTOS', version: 1 }, gerente)).rejects.toMatchObject({
      codigo: 'CATEGORIA-CON-PRODUCTOS',
    });
  });
});

describe('Entradas y salidas (CU-INV-04 y CU-INV-05)', () => {
  beforeEach(async () => {
    await new GestionarCategorias(uow).registrar(frenos, gerente);
  });

  it('alta de producto nuevo: producto, umbral y movimiento inicial (MSG-165)', async () => {
    const r = await new RegistrarMovimientos(uow).entrada(pastillas, gerente);
    expect(r).toMatchObject({ codigo: 'MSG-165', stockActual: 10, semaforo: 'VERDE' });
    expect(bd.umbrales[1]).toBe(4);
    expect(bd.movimientos).toMatchObject([{ tipo: 'ENTRADA', cantidad: 10, stockResultante: 10 }]);
  });

  it('el vendedor no registra entradas; el mecánico no registra salidas', async () => {
    await expect(new RegistrarMovimientos(uow).entrada(pastillas, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    await new RegistrarMovimientos(uow).entrada(pastillas, gerente);
    const salida = { productoId: 1, destinoTipo: 'MECANICO', destinoId: 3, cantidad: '1' };
    await expect(new RegistrarMovimientos(uow).salida(salida, mecanico)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });

  it('rechaza una salida mayor que el stock (MSG-168) sin tocar nada', async () => {
    await new RegistrarMovimientos(uow).entrada(pastillas, gerente);
    const salida = { productoId: 1, destinoTipo: 'MECANICO', destinoId: 3, cantidad: '11' };
    await expect(new RegistrarMovimientos(uow).salida(salida, vendedor)).rejects.toMatchObject({ codigo: 'MSG-168' });
    expect(bd.productos[0].stockActual).toBe(10);
    expect(bd.movimientos).toHaveLength(1);
  });

  it('exige destino y destinatario (MSG-167)', async () => {
    await new RegistrarMovimientos(uow).entrada(pastillas, gerente);
    await expect(
      new RegistrarMovimientos(uow).salida({ productoId: 1, destinoTipo: '', cantidad: '1' }, vendedor),
    ).rejects.toMatchObject({ codigo: 'MSG-167' });
    await expect(
      new RegistrarMovimientos(uow).salida({ productoId: 1, destinoTipo: 'CLIENTE', destinoId: 99, cantidad: '1' }, vendedor),
    ).rejects.toMatchObject({ codigo: 'MSG-167' });
  });

  it('descuenta el stock y avisa MSG-170 al llegar al mínimo', async () => {
    await new RegistrarMovimientos(uow).entrada(pastillas, gerente);
    const r = await new RegistrarMovimientos(uow).salida(
      { productoId: 1, destinoTipo: 'MECANICO', destinoId: 3, cantidad: '6' },
      vendedor,
    );
    expect(r).toMatchObject({ codigo: 'MSG-169', stockActual: 4, semaforo: 'ROJO', alerta: { codigo: 'MSG-170' } });
    expect(bd.movimientos[1]).toMatchObject({ tipo: 'SALIDA', cantidad: 6, stockResultante: 4 });
  });
});
