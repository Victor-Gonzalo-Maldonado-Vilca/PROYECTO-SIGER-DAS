import { describe, expect, it } from 'vitest';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { ConsultaVentasMoto, FilaVentaMoto, FiltroVentasMoto } from '../../dominio/ventas/repositorios';
import { ListarVentasMoto } from './ListarVentasMoto';

const usuario: UsuarioAutenticado = { id: 2, usuario: 'v', nombreCompleto: 'V', rol: Rol.VENDEDOR, modulos: [Modulos.VENTAS] };

function consultaCon(filas: FilaVentaMoto[]) {
  const llamadas: Array<FiltroVentasMoto | undefined> = [];
  const consulta: ConsultaVentasMoto = {
    listar: async (f) => {
      llamadas.push(f);
      return filas;
    },
    buscarClientes: async () => [],
  };
  return { consulta, llamadas };
}

describe('ILA-0013 Consultar ventas de motos', () => {
  it('sin filtros y sin datos responde MSG-49 y total 0', async () => {
    const { consulta } = consultaCon([]);
    const r = await new ListarVentasMoto(consulta).listado(usuario);
    expect(r.total).toBe(0);
    expect(r.mensaje).toEqual({ codigo: 'MSG-49', texto: 'No se encontraron ventas de motos registradas en el sistema.' });
  });

  it('con filtros y sin coincidencias responde MSG-50', async () => {
    const { consulta, llamadas } = consultaCon([]);
    const r = await new ListarVentasMoto(consulta).listado(usuario, { numeroMotor: ' abc ', cliente: '  ' });
    expect(llamadas[0]).toMatchObject({ numeroMotor: 'abc', cliente: undefined });
    expect(r.mensaje).toEqual({
      codigo: 'MSG-50',
      texto: 'No se encontraron ventas que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.',
    });
  });

  it('con resultados informa el total (LBL-06) y ningún mensaje', async () => {
    const fila = { id: 1 } as FilaVentaMoto;
    const r = await new ListarVentasMoto(consultaCon([fila, fila]).consulta).listado(usuario, { nroVenta: 'VM' });
    expect(r.total).toBe(2);
    expect(r.mensaje).toBeNull();
  });

  it('exige el módulo de ventas', async () => {
    const mecanico = { ...usuario, rol: Rol.MECANICO, modulos: [Modulos.ORDENES_SERVICIO] };
    await expect(new ListarVentasMoto(consultaCon([]).consulta).listado(mecanico)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});
