import { describe, expect, it } from 'vitest';
import { ErrorAutorizacion, ErrorDominio } from '../../dominio/compartido/errores';
import type { FilaProducto, RepositorioInventario } from '../../dominio/inventario/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { GestionarAlertasStock } from './GestionarAlertasStock';
import { evaluarAlertaStock } from './EvaluarAlertaStock';

interface Estado {
  umbral: number | null;
  stock: number;
  alertaActiva: boolean;
  alertas: string[];
  fallar: boolean;
}

function fake(estado: Estado) {
  const inventario = (tx: Estado) =>
    ({
      bloquearProducto: async (id: number) =>
        id === 1 ? { id, codigo: 'PRD-00001', nombre: 'Pastillas', stockActual: tx.stock, umbral: tx.umbral, precioVenta: 10 } : null,
      configurarUmbral: async (_id: number, u: number) => void (tx.umbral = u),
      hayAlertaActiva: async () => tx.alertaActiva,
      generarAlerta: async () => {
        tx.alertaActiva = true;
        tx.alertas.push('ACTIVA');
      },
      resolverAlerta: async () => {
        tx.alertaActiva = false;
        tx.alertas.push('RESUELTA');
      },
    }) as unknown as RepositorioInventario;
  const uow: UnidadDeTrabajo = {
    ejecutar: async (trabajo) => {
      const tx = structuredClone(estado);
      const r = await trabajo({ inventario: inventario(tx), auditoria: { registrar: async () => undefined } } as unknown as RepositoriosTransaccionales);
      if (tx.fallar) throw new Error('no debe llegar');
      Object.assign(estado, tx);
      return r;
    },
  };
  return { uow, inventario: inventario(estado) };
}

const usuario = (rol: Rol): UsuarioAutenticado => ({ id: 1, usuario: 'u', nombreCompleto: 'U', rol, modulos: [Modulos.INVENTARIO] });
const base = (): Estado => ({ umbral: null, stock: 3, alertaActiva: false, alertas: [], fallar: false });
const producto = (semaforo: FilaProducto['semaforo']) => ({ id: 1, semaforo }) as FilaProducto;

describe('ILA-0049 configurar umbral', () => {
  const caso = (e: Estado, filas: FilaProducto[] = []) =>
    new GestionarAlertasStock(fake(e).uow, { listarProductos: async () => filas, listarAlertas: async () => [] } as never);

  it('guarda el umbral y responde MSG-135', async () => {
    const e = base();
    const r = await caso(e).configurar({ productoId: 1, umbral: 5 }, usuario(Rol.GERENTE));
    expect(r.codigo).toBe('MSG-135');
    expect(e.umbral).toBe(5);
  });

  it('MSG-133 si falta el producto o el umbral', async () => {
    const e = base();
    await expect(caso(e).configurar({ umbral: 5 }, usuario(Rol.GERENTE))).rejects.toMatchObject({ codigo: 'MSG-133' });
    await expect(caso(e).configurar({ productoId: 1 }, usuario(Rol.GERENTE))).rejects.toMatchObject({ codigo: 'MSG-133' });
    expect(e.umbral).toBeNull();
  });

  it.each(['0', '-2', 'abc', '2.5'])('MSG-134 con umbral %s', async (umbral) => {
    const e = base();
    await expect(caso(e).configurar({ productoId: 1, umbral }, usuario(Rol.GERENTE))).rejects.toMatchObject({ codigo: 'MSG-134' });
    expect(e.umbral).toBeNull();
  });

  it('un vendedor no puede configurar', async () => {
    await expect(caso(base()).configurar({ productoId: 1, umbral: 5 }, usuario(Rol.VENDEDOR))).rejects.toBeInstanceOf(ErrorAutorizacion);
  });

  it('un producto inexistente no deja cambios', async () => {
    const e = base();
    await expect(caso(e).configurar({ productoId: 9, umbral: 5 }, usuario(Rol.GERENTE))).rejects.toBeInstanceOf(ErrorDominio);
    expect(e.umbral).toBeNull();
  });

  it('con stock bajo el nuevo umbral genera la alerta', async () => {
    const e = base();
    const r = await caso(e).configurar({ productoId: 1, umbral: 5 }, usuario(Rol.GERENTE));
    expect(r.notificacion?.codigo).toBe('MSG-136');
    expect(e.alertas).toEqual(['ACTIVA']);
  });
});

describe('ILA-0051 estado de stock', () => {
  it('MSG-137 si el color no tiene productos', async () => {
    const caso = new GestionarAlertasStock(fake(base()).uow, { listarProductos: async () => [producto('VERDE')] } as never);
    const r = await caso.estado(usuario(Rol.VENDEDOR), 'rojo');
    expect(r.filas).toEqual([]);
    expect(r.mensaje?.codigo).toBe('MSG-137');
  });

  it('filtra por color y sin filtro devuelve todo', async () => {
    const caso = new GestionarAlertasStock(fake(base()).uow, {
      listarProductos: async () => [producto('VERDE'), producto('ROJO'), producto('SIN_CONFIGURAR')],
    } as never);
    expect((await caso.estado(usuario(Rol.GERENTE), 'ROJO')).filas).toHaveLength(1);
    expect((await caso.estado(usuario(Rol.GERENTE), 'TODOS')).filas).toHaveLength(3);
  });
});

describe('ILA-0050 / ILA-0052 evaluarAlertaStock', () => {
  const ref = { id: 1, nombre: 'Pastillas', umbral: 5 };

  it('genera una sola alerta aunque el stock siga bajando', async () => {
    const e = base();
    const { inventario } = fake(e);
    expect((await evaluarAlertaStock(inventario, ref, 4))?.codigo).toBe('MSG-136');
    expect(await evaluarAlertaStock(inventario, ref, 2)).toBeNull();
    expect(e.alertas).toEqual(['ACTIVA']);
  });

  it('al reabastecer sobre el umbral resuelve con MSG-174', async () => {
    const e = { ...base(), alertaActiva: true };
    const { inventario } = fake(e);
    expect(await evaluarAlertaStock(inventario, ref, 5)).toBeNull();
    expect((await evaluarAlertaStock(inventario, ref, 9))?.codigo).toBe('MSG-174');
    expect(e.alertas).toEqual(['RESUELTA']);
  });

  it('sin umbral no hace nada', async () => {
    const e = base();
    expect(await evaluarAlertaStock(fake(e).inventario, { ...ref, umbral: null }, 0)).toBeNull();
    expect(e.alertas).toEqual([]);
  });
});
