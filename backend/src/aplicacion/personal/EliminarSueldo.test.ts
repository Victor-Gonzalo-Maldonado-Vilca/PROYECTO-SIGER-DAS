import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion, ErrorConflicto } from '../../dominio/compartido/errores';
import type { RepositorioSueldos } from '../../dominio/personal/repositorios';
import type { SueldoRegistrado } from '../../dominio/personal/Sueldo';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { EliminarSueldo } from './EliminarSueldo';

// Base falsa: el sueldo 10 (empleado 1) existe; cualquier otro id ya fue eliminado.
class BaseFalsa {
  sueldos: SueldoRegistrado[] = [{ id: 10, empleadoId: 1, monto: 1300, fechaVigencia: '2026-11-01' }];
  auditoria: EntradaAuditoria[] = [];
}

class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { sueldos: [...this.bd.sueldos], auditoria: [...this.bd.auditoria] };
    const sueldos: Partial<RepositorioSueldos> = {
      bloquear: async (id) => tx.sueldos.find((x) => x.id === id) ?? null,
      eliminar: async (id) => {
        tx.sueldos = tx.sueldos.filter((x) => x.id !== id);
      },
    };
    const resultado = await trabajo({
      sueldos: sueldos as RepositorioSueldos,
      auditoria: { registrar: async (e) => void tx.auditoria.push(e) },
    } as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const gerente: UsuarioAutenticado = { id: 1, usuario: 'gerente', nombreCompleto: 'G', rol: Rol.GERENTE, modulos: [Modulos.PERSONAL] };
const mecanicoConModulo: UsuarioAutenticado = { ...gerente, rol: Rol.MECANICO };

let bd: BaseFalsa;
let eliminar: EliminarSueldo;

beforeEach(() => {
  bd = new BaseFalsa();
  eliminar = new EliminarSueldo(new UnidadDeTrabajoFalsa(bd));
});

describe('ILA-0047 Eliminar registro de sueldo', () => {
  it('elimina el sueldo, audita lo borrado y responde MSG-128', async () => {
    const r = await eliminar.ejecutar(10, gerente);
    expect(r).toEqual({ codigo: 'MSG-128', mensaje: 'El registro de sueldo ha sido eliminado exitosamente.' });
    expect(bd.sueldos).toHaveLength(0);
    expect(bd.auditoria[0]).toMatchObject({
      accion: 'ELIMINAR_SUELDO',
      entidadId: 10,
      detalle: { ilacion: 'ILA-0047', empleadoId: 1, monto: 1300, fechaVigencia: '2026-11-01' },
    });
  });

  it('MSG-127 si el registro ya fue eliminado, sin auditar', async () => {
    await eliminar.ejecutar(10, gerente);
    const error = await eliminar.ejecutar(10, gerente).catch((e) => e);
    expect(error).toBeInstanceOf(ErrorConflicto);
    expect(error).toMatchObject({ codigo: 'MSG-127', message: 'El registro ya no existe o fue eliminado previamente.' });
    expect(bd.auditoria).toHaveLength(1);
  });

  it('solo el Gerente puede eliminar sueldos (RN-PER-11)', async () => {
    await expect(eliminar.ejecutar(10, mecanicoConModulo)).rejects.toBeInstanceOf(ErrorAutorizacion);
    await expect(eliminar.ejecutar(10, mecanicoConModulo)).rejects.toThrow(
      'Acceso denegado. Solo el perfil Gerente puede eliminar registros de sueldo.',
    );
    expect(bd.sueldos).toHaveLength(1);
  });
});
