import { describe, expect, it } from 'vitest';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type { ConsultaModelosVendidos, ModeloVendido } from '../../dominio/finanzas/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { ConsultarModelosMasVendidos } from './ConsultarModelosMasVendidos';

const usuario = (rol: Rol, modulos: UsuarioAutenticado['modulos']): UsuarioAutenticado => ({
  id: 7,
  usuario: rol.toLowerCase(),
  nombreCompleto: rol,
  rol,
  modulos,
});
const gerente = usuario(Rol.GERENTE, [Modulos.FINANCIERO]);
const periodo = { desde: '2026-11-01', hasta: '2026-11-30' };
const modelo: ModeloVendido = { marca: 'Honda', modelo: 'CG 150', tipoVehiculo: 'MOTO', unidades: 3, monto: 15000 };

const consultar = (filas: ModeloVendido[], filtro: object = periodo, u = gerente) => {
  const consulta: ConsultaModelosVendidos = { ranking: async () => filas };
  return new ConsultarModelosMasVendidos(consulta).ejecutar(u, filtro);
};

describe('ILA-0065 Modelos de motos con mayor salida', () => {
  it('devuelve el ranking del período', async () => {
    expect(await consultar([modelo])).toEqual({ modelos: [modelo] });
  });

  it('informa que no hubo ventas (MSG-151)', async () => {
    expect(await consultar([])).toEqual({
      codigo: 'MSG-151',
      mensaje: 'No se encontraron ventas de motos registradas para el período y tipo de vehículo seleccionados.',
      modelos: [],
    });
  });

  it.each([{}, { desde: '2026-11-01' }, { desde: '2026-12-01', hasta: '2026-11-30' }, { ...periodo, hasta: 'x' }])(
    'rechaza el rango inválido (%#)',
    async (filtro) => {
      await expect(consultar([modelo], filtro)).rejects.toMatchObject({
        codigo: 'MSG-150',
        message: 'El rango de fechas seleccionado no es válido. Verifique los datos ingresados.',
      });
    },
  );

  it.each([
    ['MOTO', 'MOTO'],
    ['MOTOCARGUERO', 'MOTOCARGUERO'],
    ['TODOS', undefined],
    [undefined, undefined],
  ])('SEL-36 «%s» filtra por tipo de vehículo', async (tipo, esperado) => {
    let recibido: unknown = 'sin llamar';
    const consulta: ConsultaModelosVendidos = {
      ranking: async (_desde, _hasta, t) => {
        recibido = t;
        return [modelo];
      },
    };
    await new ConsultarModelosMasVendidos(consulta).ejecutar(gerente, { ...periodo, tipo });
    expect(recibido).toBe(esperado);
  });

  it('rechaza un tipo de vehículo desconocido', async () => {
    await expect(consultar([modelo], { ...periodo, tipo: 'AUTO' })).rejects.toMatchObject({
      codigo: 'VAL-TIPO-VEHICULO',
    });
  });

  it('exige el módulo financiero', async () => {
    await expect(consultar([modelo], periodo, usuario(Rol.VENDEDOR, [Modulos.VENTAS]))).rejects.toBeInstanceOf(
      ErrorAutorizacion,
    );
  });
});
