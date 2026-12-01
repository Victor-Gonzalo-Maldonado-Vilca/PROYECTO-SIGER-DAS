import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion, ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import type { OpcionPerfil } from '../../dominio/seguridad/Cuenta';
import type { EmpleadoParaCuenta, NuevaCuenta, RepositorioCuentas } from '../../dominio/seguridad/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { RegistrarCuenta, type GeneradorHash } from './RegistrarCuenta';

// Base falsa: el empleado 1 (Mecánico) no tiene cuenta; el 2 ya tiene la cuenta 5; existe el usuario «gerente».
class BaseFalsa {
  empleados: EmpleadoParaCuenta[] = [
    { id: 1, nombreCompleto: 'Ana Quispe', rol: Rol.MECANICO, usuarioId: null },
    { id: 2, nombreCompleto: 'Luis Condori', rol: Rol.VENDEDOR, usuarioId: 5 },
  ];
  perfiles: OpcionPerfil[] = [
    { id: 1, nombre: 'Gerente', rol: Rol.GERENTE },
    { id: 3, nombre: 'Mecánico', rol: Rol.MECANICO },
  ];
  cuentas: Array<NuevaCuenta & { id: number }> = [
    { id: 5, usuario: 'gerente', contrasenaHash: 'x', nombreCompleto: 'G', perfilId: 1 },
  ];
  auditoria: EntradaAuditoria[] = [];
}

class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = {
      empleados: this.bd.empleados.map((e) => ({ ...e })),
      cuentas: [...this.bd.cuentas],
      auditoria: [...this.bd.auditoria],
    };
    const cuentas: RepositorioCuentas = {
      bloquearEmpleado: async (id) => tx.empleados.find((e) => e.id === id) ?? null,
      perfil: async (id) => this.bd.perfiles.find((p) => p.id === id) ?? null,
      existeUsuario: async (u) => tx.cuentas.some((c) => c.usuario.toLowerCase() === u.toLowerCase()),
      registrar: async (c) => {
        const id = tx.cuentas.length + 10;
        tx.cuentas.push({ ...c, id });
        return id;
      },
      vincularEmpleado: async (empleadoId, usuarioId) => {
        tx.empleados.find((e) => e.id === empleadoId)!.usuarioId = usuarioId;
      },
    };
    const resultado = await trabajo({
      cuentas,
      auditoria: { registrar: async (e) => void tx.auditoria.push(e) },
    } as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const hashFalso: GeneradorHash = { generar: async (t) => `hash(${t})` };

const gerente: UsuarioAutenticado = { id: 5, usuario: 'gerente', nombreCompleto: 'G', rol: Rol.GERENTE, modulos: [Modulos.SEGURIDAD] };
const vendedor: UsuarioAutenticado = { ...gerente, id: 6, rol: Rol.VENDEDOR, modulos: [Modulos.VENTAS] };

const entrada = { empleadoId: '1', usuario: 'aquispe', contrasena: 'Taller2026!', confirmacion: 'Taller2026!', perfilId: '3' };

let bd: BaseFalsa;
let registrar: RegistrarCuenta;

beforeEach(() => {
  bd = new BaseFalsa();
  registrar = new RegistrarCuenta(new UnidadDeTrabajoFalsa(bd), hashFalso);
});

describe('ILA-0067 Registrar cuenta de usuario', () => {
  it('crea la cuenta ACTIVA con la contraseña cifrada, la vincula al empleado y responde MSG-155', async () => {
    const r = await registrar.ejecutar(entrada, gerente);
    expect(r).toMatchObject({ codigo: 'MSG-155', mensaje: 'La cuenta de usuario ha sido registrada exitosamente en el sistema.' });
    const cuenta = bd.cuentas.find((c) => c.id === r.usuarioId);
    expect(cuenta).toMatchObject({ usuario: 'aquispe', contrasenaHash: 'hash(Taller2026!)', nombreCompleto: 'Ana Quispe', perfilId: 3 });
    expect(bd.empleados[0].usuarioId).toBe(r.usuarioId);
  });

  it('la auditoría no guarda la contraseña ni su hash (RN-SEG-07)', async () => {
    await registrar.ejecutar(entrada, gerente);
    const detalle = JSON.stringify(bd.auditoria[0]);
    expect(bd.auditoria[0]).toMatchObject({ accion: 'REGISTRAR_CUENTA', entidad: 'Tab_usuario' });
    expect(detalle).not.toContain('Taller2026!');
  });

  it.each(['empleadoId', 'usuario', 'contrasena', 'confirmacion', 'perfilId'])('MSG-152 si falta %s', async (campo) => {
    await expect(registrar.ejecutar({ ...entrada, [campo]: '' }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-152',
      message: 'Todos los campos son obligatorios. Por favor, complete la información solicitada.',
      campo,
    });
    expect(bd.cuentas).toHaveLength(1);
  });

  it('MSG-153 si la confirmación no coincide', async () => {
    await expect(registrar.ejecutar({ ...entrada, confirmacion: 'Taller2026?' }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-153',
      message: 'La contraseña y su confirmación no coinciden. Verifique e intente nuevamente.',
    });
  });

  it('MSG-154 si el usuario ya existe, sin distinguir mayúsculas', async () => {
    const error = await registrar.ejecutar({ ...entrada, usuario: 'GERENTE' }, gerente).catch((e) => e);
    expect(error).toBeInstanceOf(ErrorConflicto);
    expect(error).toMatchObject({
      codigo: 'MSG-154',
      message: 'El nombre de usuario ingresado ya se encuentra registrado. Por favor, elija un nombre de usuario distinto.',
    });
    expect(bd.empleados[0].usuarioId).toBeNull();
  });

  it('rechaza una contraseña de menos de 8 caracteres', async () => {
    await expect(
      registrar.ejecutar({ ...entrada, contrasena: 'corta1', confirmacion: 'corta1' }, gerente),
    ).rejects.toMatchObject({ codigo: 'VAL-CONTRASENA', campo: 'contrasena' });
  });

  it.each(['a b', 'añez', 'ab', 'x'.repeat(41)])('rechaza el usuario «%s»', async (usuario) => {
    await expect(registrar.ejecutar({ ...entrada, usuario }, gerente)).rejects.toMatchObject({ codigo: 'VAL-USUARIO' });
  });

  it('RN-SEG-05: un empleado con cuenta no recibe otra', async () => {
    await expect(registrar.ejecutar({ ...entrada, empleadoId: '2', perfilId: '1' }, gerente)).rejects.toMatchObject({
      codigo: 'EMPLEADO-CON-CUENTA',
    });
  });

  it('el perfil debe existir y corresponder al rol del empleado', async () => {
    await expect(registrar.ejecutar({ ...entrada, perfilId: '1' }, gerente)).rejects.toMatchObject({ codigo: 'PERFIL-NO-VALIDO' });
    await expect(registrar.ejecutar({ ...entrada, perfilId: '99' }, gerente)).rejects.toMatchObject({ codigo: 'PERFIL-NO-VALIDO' });
  });

  it('empleado inexistente', async () => {
    const error = await registrar.ejecutar({ ...entrada, empleadoId: '77' }, gerente).catch((e) => e);
    expect(error).toBeInstanceOf(ErrorDominio);
    expect(error).toMatchObject({ codigo: 'NO-ENCONTRADO' });
  });

  it('solo un perfil con MOD-01 gestiona usuarios', async () => {
    await expect(registrar.ejecutar(entrada, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    expect(bd.cuentas).toHaveLength(1);
  });
});
