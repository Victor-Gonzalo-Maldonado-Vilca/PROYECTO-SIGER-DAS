import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion, ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import type { CuentaBloqueada } from '../../dominio/seguridad/Cuenta';
import type { RepositorioCuentas } from '../../dominio/seguridad/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { DesactivarCuenta } from './DesactivarCuenta';

// Base falsa: 1 y 2 = Gerentes activos; 4 = Mecánico activo; 5 = Vendedor ya inactivo.
class BaseFalsa {
  cuentas: CuentaBloqueada[] = [
    { id: 1, usuario: 'gerente', perfilId: 1, rolPerfil: Rol.GERENTE, estado: 'ACTIVA', version: 1, rolEmpleado: null },
    { id: 2, usuario: 'gerente2', perfilId: 1, rolPerfil: Rol.GERENTE, estado: 'ACTIVA', version: 1, rolEmpleado: Rol.GERENTE },
    { id: 4, usuario: 'aquispe', perfilId: 3, rolPerfil: Rol.MECANICO, estado: 'ACTIVA', version: 2, rolEmpleado: Rol.MECANICO },
    { id: 5, usuario: 'vrojas', perfilId: 2, rolPerfil: Rol.VENDEDOR, estado: 'INACTIVA', version: 3, rolEmpleado: Rol.VENDEDOR },
  ];
  auditoria: EntradaAuditoria[] = [];
}

class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { cuentas: this.bd.cuentas.map((c) => ({ ...c })), auditoria: [...this.bd.auditoria] };
    const cuentas: Partial<RepositorioCuentas> = {
      bloquearGerentesActivos: async () =>
        tx.cuentas.filter((c) => c.estado === 'ACTIVA' && c.rolPerfil === Rol.GERENTE).map((c) => c.id),
      bloquearCuenta: async (id) => {
        const c = tx.cuentas.find((x) => x.id === id);
        return c ? { ...c } : null;
      },
      desactivar: async (id) => {
        const c = tx.cuentas.find((x) => x.id === id)!;
        Object.assign(c, { estado: 'INACTIVA', version: c.version + 1 });
      },
    };
    const resultado = await trabajo({
      cuentas: cuentas as RepositorioCuentas,
      auditoria: { registrar: async (e) => void tx.auditoria.push(e) },
    } as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const gerente: UsuarioAutenticado = { id: 1, usuario: 'gerente', nombreCompleto: 'G', rol: Rol.GERENTE, modulos: [Modulos.SEGURIDAD] };
const vendedor: UsuarioAutenticado = { ...gerente, id: 3, rol: Rol.VENDEDOR, modulos: [Modulos.VENTAS] };

let bd: BaseFalsa;
let desactivar: DesactivarCuenta;
const cuenta = (id: number) => bd.cuentas.find((c) => c.id === id)!;

beforeEach(() => {
  bd = new BaseFalsa();
  desactivar = new DesactivarCuenta(new UnidadDeTrabajoFalsa(bd));
});

describe('ILA-0070 Desactivar cuenta de usuario', () => {
  it('pasa la cuenta a INACTIVA, responde MSG-161 y lo audita', async () => {
    const r = await desactivar.ejecutar(4, gerente);
    expect(r).toEqual({
      codigo: 'MSG-161',
      mensaje: 'La cuenta de usuario ha sido desactivada exitosamente. El usuario ya no podrá iniciar sesión.',
    });
    expect(cuenta(4)).toMatchObject({ estado: 'INACTIVA', version: 3 });
    expect(bd.auditoria[0]).toMatchObject({ accion: 'DESACTIVAR_CUENTA', entidadId: 4, detalle: { ilacion: 'ILA-0070' } });
  });

  it('MSG-160 si es la propia cuenta del actor', async () => {
    await expect(desactivar.ejecutar(1, gerente)).rejects.toMatchObject({ codigo: 'MSG-160' });
    expect(cuenta(1).estado).toBe('ACTIVA');
  });

  it('MSG-160 si ya está inactiva, sin escribir ni auditar', async () => {
    const error = await desactivar.ejecutar(5, gerente).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorConflicto);
    expect(error).toMatchObject({ codigo: 'MSG-160' });
    expect(cuenta(5).version).toBe(3);
    expect(bd.auditoria).toHaveLength(0);
  });

  it('permite desactivar a otro Gerente si queda uno activo', async () => {
    await desactivar.ejecutar(2, gerente);
    expect(cuenta(2).estado).toBe('INACTIVA');
  });

  it('RN-SEG-10: no desactiva la última cuenta activa de Gerente', async () => {
    cuenta(1).estado = 'INACTIVA';
    const actor = { ...gerente, id: 4 };
    await expect(desactivar.ejecutar(2, actor)).rejects.toMatchObject({ codigo: 'ULTIMO-GERENTE' });
    expect(cuenta(2).estado).toBe('ACTIVA');
  });

  it('cuenta inexistente', async () => {
    const error = await desactivar.ejecutar(99, gerente).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorDominio);
    expect(error).toMatchObject({ codigo: 'NO-ENCONTRADO' });
  });

  it('exige el módulo MOD-01', async () => {
    await expect(desactivar.ejecutar(4, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    expect(cuenta(4).estado).toBe('ACTIVA');
  });
});
