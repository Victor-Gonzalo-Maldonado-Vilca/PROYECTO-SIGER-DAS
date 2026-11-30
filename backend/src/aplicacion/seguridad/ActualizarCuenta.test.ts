import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion, ErrorConflicto } from '../../dominio/compartido/errores';
import type { CuentaBloqueada, OpcionPerfil } from '../../dominio/seguridad/Cuenta';
import type { RepositorioCuentas } from '../../dominio/seguridad/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { ActualizarCuenta } from './ActualizarCuenta';
import type { GeneradorHash } from './RegistrarCuenta';

type CuentaFalsa = CuentaBloqueada & { hash: string };

// Base falsa: cuenta 1 = único Gerente activo (sin empleado); cuenta 4 = Mecánico con empleado.
class BaseFalsa {
  perfiles: OpcionPerfil[] = [
    { id: 1, nombre: 'Gerente', rol: Rol.GERENTE },
    { id: 2, nombre: 'Vendedor', rol: Rol.VENDEDOR },
    { id: 3, nombre: 'Mecánico', rol: Rol.MECANICO },
    { id: 5, nombre: 'Mecánico jefe', rol: Rol.MECANICO },
  ];
  cuentas: CuentaFalsa[] = [
    { id: 1, usuario: 'gerente', perfilId: 1, rolPerfil: Rol.GERENTE, estado: 'ACTIVA', version: 1, rolEmpleado: null, hash: 'h-g' },
    { id: 4, usuario: 'aquispe', perfilId: 3, rolPerfil: Rol.MECANICO, estado: 'ACTIVA', version: 2, rolEmpleado: Rol.MECANICO, hash: 'h-a' },
  ];
  auditoria: EntradaAuditoria[] = [];
}

class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { cuentas: this.bd.cuentas.map((c) => ({ ...c })), auditoria: [...this.bd.auditoria] };
    const perfil = (id: number) => this.bd.perfiles.find((p) => p.id === id) ?? null;
    const cuentas: Partial<RepositorioCuentas> = {
      perfil: async (id) => perfil(id),
      bloquearGerentesActivos: async () =>
        tx.cuentas.filter((c) => c.estado === 'ACTIVA' && c.rolPerfil === Rol.GERENTE).map((c) => c.id),
      bloquearCuenta: async (id) => {
        const c = tx.cuentas.find((x) => x.id === id);
        return c ? { ...c } : null;
      },
      actualizar: async (id, perfilId, hash) => {
        const c = tx.cuentas.find((x) => x.id === id)!;
        Object.assign(c, { perfilId, rolPerfil: perfil(perfilId)!.rol, hash: hash ?? c.hash, version: c.version + 1 });
        return c.version;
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

const hashFalso: GeneradorHash = { generar: async (t) => `hash(${t})` };
const gerente: UsuarioAutenticado = { id: 1, usuario: 'gerente', nombreCompleto: 'G', rol: Rol.GERENTE, modulos: [Modulos.SEGURIDAD] };
const vendedor: UsuarioAutenticado = { ...gerente, id: 2, rol: Rol.VENDEDOR, modulos: [Modulos.VENTAS] };

let bd: BaseFalsa;
let actualizar: ActualizarCuenta;
const ana = () => bd.cuentas.find((c) => c.id === 4)!;

beforeEach(() => {
  bd = new BaseFalsa();
  actualizar = new ActualizarCuenta(new UnidadDeTrabajoFalsa(bd), hashFalso);
});

describe('ILA-0069 Actualizar perfil y contraseña de cuenta', () => {
  it('cambia solo el perfil si la contraseña llega vacía, y responde MSG-159 con la nueva versión', async () => {
    const r = await actualizar.ejecutar(4, { perfilId: '5', contrasena: '', confirmacion: '', version: '2' }, gerente);
    expect(r).toEqual({ codigo: 'MSG-159', mensaje: 'Los datos de la cuenta han sido actualizados exitosamente.', version: 3 });
    expect(ana()).toMatchObject({ perfilId: 5, hash: 'h-a', version: 3 });
    expect(bd.auditoria[0]).toMatchObject({ accion: 'ACTUALIZAR_CUENTA', detalle: { contrasenaCambiada: false } });
  });

  it('cifra la nueva contraseña y la auditoría no la guarda', async () => {
    await actualizar.ejecutar(4, { perfilId: '3', contrasena: 'Nueva2026!', confirmacion: 'Nueva2026!', version: '2' }, gerente);
    expect(ana().hash).toBe('hash(Nueva2026!)');
    expect(bd.auditoria[0].detalle).toMatchObject({ contrasenaCambiada: true });
    expect(JSON.stringify(bd.auditoria)).not.toContain('Nueva2026!');
  });

  it.each([
    ['Nueva2026!', 'Otra2026!'],
    ['', 'Nueva2026!'],
  ])('MSG-157 si la contraseña «%s» no coincide con «%s»', async (contrasena, confirmacion) => {
    await expect(
      actualizar.ejecutar(4, { perfilId: '3', contrasena, confirmacion, version: '2' }, gerente),
    ).rejects.toMatchObject({
      codigo: 'MSG-157',
      message: 'La nueva contraseña y su confirmación no coinciden. Verifique e intente nuevamente.',
    });
  });

  it('rechaza una nueva contraseña de menos de 8 caracteres', async () => {
    await expect(
      actualizar.ejecutar(4, { perfilId: '3', contrasena: 'corta1', confirmacion: 'corta1', version: '2' }, gerente),
    ).rejects.toMatchObject({ codigo: 'VAL-CONTRASENA' });
  });

  it.each([
    ['vacío', ''],
    ['inexistente', '99'],
    ['de otro rol que el empleado', '2'],
  ])('MSG-158 con un perfil %s', async (_caso, perfilId) => {
    await expect(actualizar.ejecutar(4, { perfilId, version: '2' }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-158',
      message: 'Debe seleccionar un perfil válido para la cuenta.',
    });
    expect(ana().perfilId).toBe(3);
  });

  it('conflicto si otra sesión modificó la cuenta (CU-SEG-05 6.a)', async () => {
    const error = await actualizar.ejecutar(4, { perfilId: '5', version: '1' }, gerente).catch((e) => e);
    expect(error).toBeInstanceOf(ErrorConflicto);
    expect(error).toMatchObject({ codigo: 'CUENTA-MODIFICADA' });
    expect(ana().version).toBe(2);
  });

  it('RN-SEG-10: no quita el perfil de Gerente a la única cuenta activa de Gerente', async () => {
    await expect(actualizar.ejecutar(1, { perfilId: '2', version: '1' }, gerente)).rejects.toMatchObject({
      codigo: 'ULTIMO-GERENTE',
    });
    // Con otro Gerente activo sí se permite.
    bd.cuentas.push({ ...bd.cuentas[0], id: 7, usuario: 'gerente2' });
    await expect(actualizar.ejecutar(1, { perfilId: '2', version: '1' }, gerente)).resolves.toMatchObject({ codigo: 'MSG-159' });
  });

  it('cuenta inexistente', async () => {
    await expect(actualizar.ejecutar(99, { perfilId: '3', version: '1' }, gerente)).rejects.toMatchObject({
      codigo: 'NO-ENCONTRADO',
    });
  });

  it('solo un perfil con MOD-01 actualiza cuentas', async () => {
    await expect(actualizar.ejecutar(4, { perfilId: '5', version: '2' }, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    expect(ana().perfilId).toBe(3);
  });
});
