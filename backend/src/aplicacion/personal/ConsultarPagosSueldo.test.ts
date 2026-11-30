import { beforeEach, describe, expect, it } from 'vitest';
import { ErrorAutorizacion, ErrorDominio } from '../../dominio/compartido/errores';
import type { ConsultaPagosSueldo } from '../../dominio/personal/repositorios';
import type { FilaPago, FiltroPagos } from '../../dominio/personal/Sueldo';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { ConsultarPagosSueldo } from './ConsultarPagosSueldo';

const pagos: FilaPago[] = [
  { id: 2, empleadoId: 1, codigoEmpleado: 'EMP-0001', empleado: 'Ana', monto: 800, fechaPago: '2026-11-15' },
  { id: 1, empleadoId: 2, codigoEmpleado: 'EMP-0002', empleado: 'Luis', monto: 900, fechaPago: '2026-10-31' },
];

// Consulta falsa que aplica los filtros como el SELECT y recuerda el último recibido.
class ConsultaFalsa implements ConsultaPagosSueldo {
  filtros: FiltroPagos[] = [];
  async listar(f: FiltroPagos = {}) {
    this.filtros.push(f);
    return pagos.filter(
      (p) =>
        (f.empleadoId === undefined || p.empleadoId === f.empleadoId) &&
        (f.desde === undefined || p.fechaPago >= f.desde) &&
        (f.hasta === undefined || p.fechaPago <= f.hasta),
    );
  }
  async empleadosConSueldo() {
    return [];
  }
}

const gerente: UsuarioAutenticado = { id: 1, usuario: 'gerente', nombreCompleto: 'G', rol: Rol.GERENTE, modulos: [Modulos.PERSONAL] };
const vendedorConModulo: UsuarioAutenticado = { ...gerente, id: 2, rol: Rol.VENDEDOR };

let consulta: ConsultaFalsa;
let caso: ConsultarPagosSueldo;

beforeEach(() => {
  consulta = new ConsultaFalsa();
  caso = new ConsultarPagosSueldo(consulta);
});

describe('ILA-0045 Consultar historial de pagos', () => {
  it('sin filtros (carga inicial y BTN-16) devuelve todos los pagos', async () => {
    expect(await caso.listar(gerente)).toHaveLength(2);
    expect(await caso.listar(gerente, { empleadoId: '', desde: '', hasta: undefined })).toHaveLength(2);
    expect(consulta.filtros).toEqual([{}, {}]);
  });

  it('combina empleado y período (BTN-13)', async () => {
    const r = await caso.listar(gerente, { empleadoId: '1', desde: '2026-11-01', hasta: '2026-11-30' });
    expect(r.map((p) => p.id)).toEqual([2]);
    expect(consulta.filtros[0]).toEqual({ empleadoId: 1, desde: '2026-11-01', hasta: '2026-11-30' });
  });

  it('acepta un solo extremo del período', async () => {
    expect((await caso.listar(gerente, { hasta: '2026-10-31' })).map((p) => p.id)).toEqual([1]);
  });

  it('sin coincidencias devuelve la lista vacía (la pantalla muestra MSG-114)', async () => {
    expect(await caso.listar(gerente, { desde: '2027-01-01' })).toEqual([]);
  });

  it('MSG-113 si la fecha inicial es posterior a la final, sin consultar', async () => {
    const error = await caso.listar(gerente, { desde: '2026-11-30', hasta: '2026-11-01' }).catch((e) => e);
    expect(error).toBeInstanceOf(ErrorDominio);
    expect(error).toMatchObject({
      codigo: 'MSG-113',
      message: 'El periodo seleccionado no es válido. La fecha inicial no puede ser posterior a la fecha final.',
    });
    expect(consulta.filtros).toHaveLength(0);
  });

  it('rechaza fechas inexistentes y un empleado inválido', async () => {
    await expect(caso.listar(gerente, { desde: '2026-02-30' })).rejects.toMatchObject({ codigo: 'MSG-113' });
    await expect(caso.listar(gerente, { empleadoId: 'abc' })).rejects.toMatchObject({ codigo: 'NO-ENCONTRADO' });
  });

  it('solo el Gerente puede consultar el historial', async () => {
    await expect(caso.listar(vendedorConModulo)).rejects.toBeInstanceOf(ErrorAutorizacion);
    await expect(caso.listar(vendedorConModulo)).rejects.toThrow(
      'Acceso denegado. Solo el perfil Gerente puede consultar el historial de pagos.',
    );
  });
});
