import { describe, expect, it } from 'vitest';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type { ConsultaProductosVendidos, ProductoVendido } from '../../dominio/finanzas/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { ConsultarProductosMasVendidos } from './ConsultarProductosMasVendidos';

const usuario = (rol: Rol, modulos: UsuarioAutenticado['modulos']): UsuarioAutenticado => ({
  id: 7,
  usuario: rol.toLowerCase(),
  nombreCompleto: rol,
  rol,
  modulos,
});
const gerente = usuario(Rol.GERENTE, [Modulos.FINANCIERO]);
const vendedor = usuario(Rol.VENDEDOR, [Modulos.VENTAS]);
const periodo = { desde: '2026-11-01', hasta: '2026-11-30' };
const producto: ProductoVendido = { codigo: 'PRD-00001', nombre: 'Bujía', categoria: 'Motor', cantidad: 4, monto: 60 };

const falsa = (filas: ProductoVendido[], recibido: unknown[] = []): ConsultaProductosVendidos => ({
  ranking: async (...args) => {
    recibido.push(args);
    return filas;
  },
  categorias: async () => [{ id: 3, nombre: 'Motor' }],
});

const consultar = (filas: ProductoVendido[], filtro: object = periodo, u = gerente) =>
  new ConsultarProductosMasVendidos(falsa(filas)).ejecutar(u, filtro);

describe('ILA-0064 Productos más vendidos', () => {
  it('devuelve el ranking del período', async () => {
    expect(await consultar([producto])).toEqual({ productos: [producto] });
  });

  it('informa que no hubo ventas (MSG-149)', async () => {
    expect(await consultar([])).toEqual({
      codigo: 'MSG-149',
      mensaje: 'No se encontraron ventas registradas para el período y categoría seleccionados.',
      productos: [],
    });
  });

  it.each([{}, { desde: '2026-11-01' }, { desde: '2026-12-01', hasta: '2026-11-30' }, { ...periodo, hasta: 'x' }])(
    'rechaza el rango inválido sin consultar (%#)',
    async (filtro) => {
      const recibido: unknown[] = [];
      await expect(new ConsultarProductosMasVendidos(falsa([producto], recibido)).ejecutar(gerente, filtro)).rejects.toMatchObject({
        codigo: 'MSG-148',
        message: 'El rango de fechas seleccionado no es válido. Verifique los datos ingresados.',
      });
      expect(recibido).toEqual([]);
    },
  );

  it.each([
    ['3', 3],
    ['TODAS', undefined],
    [undefined, undefined],
  ])('SEL-34 «%s» filtra por categoría', async (categoria, esperado) => {
    const recibido: unknown[] = [];
    await new ConsultarProductosMasVendidos(falsa([producto], recibido)).ejecutar(gerente, { ...periodo, categoria });
    expect(recibido).toEqual([[periodo.desde, periodo.hasta, esperado]]);
  });

  it.each(['x', '0', '-1', '1.5'])('rechaza la categoría «%s»', async (categoria) => {
    await expect(consultar([producto], { ...periodo, categoria })).rejects.toMatchObject({ codigo: 'VAL-CATEGORIA' });
  });

  it('SEL-34: lista las categorías', async () => {
    expect(await new ConsultarProductosMasVendidos(falsa([])).categorias(gerente)).toEqual([{ id: 3, nombre: 'Motor' }]);
  });

  it('exige el módulo financiero', async () => {
    const caso = new ConsultarProductosMasVendidos(falsa([producto]));
    await expect(caso.ejecutar(vendedor, periodo)).rejects.toBeInstanceOf(ErrorAutorizacion);
    await expect(caso.categorias(vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});
