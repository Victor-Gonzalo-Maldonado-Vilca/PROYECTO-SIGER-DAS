import { describe, expect, it } from 'vitest';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { CalcularUtilidad } from './CalcularUtilidad';

const usuario = (modulos: UsuarioAutenticado['modulos']): UsuarioAutenticado => ({
  id: 1,
  usuario: 'u',
  nombreCompleto: 'u',
  rol: Rol.GERENTE,
  modulos,
});
const gerente = usuario([Modulos.FINANCIERO]);
const periodo = { desde: '2026-11-01', hasta: '2026-11-30' };
const caso = (ingresos: number | null, gastos: number | null, sueldos: number | null = null) =>
  new CalcularUtilidad({ totales: async () => ({ ingresos, gastos, sueldos }) });

describe('ILA-0043 Calcular utilidad del período', () => {
  it('resta los gastos a los ingresos sin error de redondeo (MSG-121)', async () => {
    expect(await caso(0.3, 0.1).ejecutar(gerente, periodo)).toEqual({
      codigo: 'MSG-121',
      mensaje: 'El cálculo de la utilidad del periodo se ha generado exitosamente.',
      ingresos: 0.3,
      gastos: 0.1,
      gastosOperativos: 0.1,
      sueldos: 0,
      utilidad: 0.2,
    });
  });

  it('admite pérdida y un lado sin registros', async () => {
    expect(await caso(null, 50).ejecutar(gerente, periodo)).toMatchObject({ ingresos: 0, gastos: 50, utilidad: -50 });
  });

  it('S20: suma los sueldos pagados a los gastos y los desglosa', async () => {
    expect(await caso(1000, 0.1, 0.2).ejecutar(gerente, periodo)).toMatchObject({
      gastos: 0.3,
      gastosOperativos: 0.1,
      sueldos: 0.2,
      utilidad: 999.7,
    });
  });

  it('S20: un período con solo sueldos tiene registros', async () => {
    expect(await caso(null, null, 1500).ejecutar(gerente, periodo)).toMatchObject({ gastos: 1500, utilidad: -1500 });
  });

  it('advierte un período sin registros (MSG-120)', async () => {
    await expect(caso(null, null).ejecutar(gerente, periodo)).rejects.toMatchObject({
      codigo: 'MSG-120',
      message: 'No existen registros de ingresos ni de gastos para el periodo seleccionado.',
    });
  });

  it.each([{ desde: '2026-11-02', hasta: '2026-11-01' }, { desde: '', hasta: '2026-11-01' }, {}])(
    'rechaza un período inválido (MSG-113) %#',
    async (filtro) => {
      await expect(caso(1, 1).ejecutar(gerente, filtro)).rejects.toMatchObject({
        codigo: 'MSG-113',
        message: 'El periodo seleccionado no es válido. La fecha inicial no puede ser posterior a la fecha final.',
      });
    },
  );

  it('niega el cálculo sin permiso', async () => {
    await expect(caso(1, 1).ejecutar(usuario([Modulos.VENTAS]), periodo)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});
