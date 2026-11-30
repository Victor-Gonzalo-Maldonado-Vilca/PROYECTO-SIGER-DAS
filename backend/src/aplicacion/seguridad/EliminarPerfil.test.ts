import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type { PerfilBloqueado } from '../../dominio/seguridad/Perfil';
import type { RepositorioPerfiles } from '../../dominio/seguridad/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { EliminarPerfil } from './EliminarPerfil';

const perfil = (id: number, codigo: string, nombre: string, rol: Rol): PerfilBloqueado => ({
  id,
  codigo,
  nombre,
  rol,
  descripcion: null,
  modulos: ['MOD-02'],
  version: 1,
});

// PRF-01 de fábrica; 4 sin cuentas; 5 con una cuenta activa; 6 solo con una cuenta inactiva.
class BaseFalsa {
  perfiles = [
    perfil(1, 'PRF-01', 'Gerente', Rol.GERENTE),
    perfil(4, 'PRF-04', 'Mecánico jefe', Rol.MECANICO),
    perfil(5, 'PRF-05', 'Caja', Rol.VENDEDOR),
    perfil(6, 'PRF-06', 'Temporal', Rol.VENDEDOR),
  ];
  cuentas: Record<number, { activas: number; inactivas: number }> = {
    1: { activas: 1, inactivas: 0 },
    5: { activas: 1, inactivas: 2 },
    6: { activas: 0, inactivas: 1 },
  };
  auditoria: EntradaAuditoria[] = [];
}

class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { perfiles: [...this.bd.perfiles], auditoria: [...this.bd.auditoria] };
    const perfiles: Partial<RepositorioPerfiles> = {
      bloquearPerfil: async (id) => tx.perfiles.find((p) => p.id === id) ?? null,
      contarCuentasDelPerfil: async (id) => this.bd.cuentas[id] ?? { activas: 0, inactivas: 0 },
      eliminar: async (id) => {
        tx.perfiles = tx.perfiles.filter((p) => p.id !== id);
      },
    };
    const resultado = await trabajo({
      perfiles: perfiles as RepositorioPerfiles,
      auditoria: { registrar: async (e) => void tx.auditoria.push(e) },
    } as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const gerente: UsuarioAutenticado = { id: 1, usuario: 'gerente', nombreCompleto: 'G', rol: Rol.GERENTE, modulos: [Modulos.SEGURIDAD] };
const vendedor: UsuarioAutenticado = { ...gerente, id: 2, rol: Rol.VENDEDOR, modulos: [Modulos.VENTAS] };

let bd: BaseFalsa;
let eliminar: EliminarPerfil;
const existe = (id: number) => bd.perfiles.some((p) => p.id === id);

beforeEach(() => {
  bd = new BaseFalsa();
  eliminar = new EliminarPerfil(new UnidadDeTrabajoFalsa(bd));
});

describe('ILA-0034 Eliminar perfil de permisos', () => {
  it('BTN-49: un perfil sin cuentas se puede eliminar y devuelve los datos de LBL-18', async () => {
    await expect(eliminar.verificar(4, gerente)).resolves.toEqual({ codigo: 'PRF-04', nombre: 'Mecánico jefe', rol: Rol.MECANICO });
    expect(existe(4)).toBe(true);
  });

  it('BTN-50: elimina el perfil, responde MSG-102 y lo audita', async () => {
    const r = await eliminar.ejecutar(4, gerente);
    expect(r).toEqual({
      codigo: 'MSG-102',
      mensaje: 'El perfil de permisos ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse.',
    });
    expect(existe(4)).toBe(false);
    expect(bd.auditoria[0]).toMatchObject({ accion: 'ELIMINAR_PERFIL', entidadId: 4, detalle: { ilacion: 'ILA-0034', codigo: 'PRF-04' } });
  });

  it('MSG-101 al pulsar BTN-49 si hay cuentas activas con ese perfil', async () => {
    await expect(eliminar.verificar(5, gerente)).rejects.toMatchObject({
      codigo: 'MSG-101',
      message:
        'No es posible eliminar el perfil de permisos seleccionado porque existen usuarios activos asociados a este rol en el sistema. Por favor, reasigne dichos usuarios a otro perfil o desactívelos antes de proceder con la eliminación.',
    });
  });

  it('MSG-101 de la confirmación si aparecieron cuentas activas mientras MOD-13 estaba abierto', async () => {
    await expect(eliminar.ejecutar(5, gerente)).rejects.toMatchObject({
      codigo: 'MSG-101',
      message: 'No es posible eliminar el perfil: se detectaron usuarios activos asociados al rol durante la confirmación.',
    });
    expect(existe(5)).toBe(true);
    expect(bd.auditoria).toHaveLength(0);
  });

  it('no elimina un perfil que solo tiene cuentas desactivadas (historial, RN-SEG-09)', async () => {
    await expect(eliminar.verificar(6, gerente)).rejects.toMatchObject({ codigo: 'PERFIL-CON-HISTORIAL' });
    await expect(eliminar.ejecutar(6, gerente)).rejects.toMatchObject({ codigo: 'PERFIL-CON-HISTORIAL' });
    expect(existe(6)).toBe(true);
  });

  it('RN-SEG-17: el perfil Gerente de fábrica está protegido', async () => {
    bd.cuentas[1] = { activas: 0, inactivas: 0 };
    await expect(eliminar.verificar(1, gerente)).rejects.toMatchObject({ codigo: 'PERFIL-PROTEGIDO' });
    await expect(eliminar.ejecutar(1, gerente)).rejects.toMatchObject({ codigo: 'PERFIL-PROTEGIDO' });
    expect(existe(1)).toBe(true);
  });

  it('perfil inexistente y permiso MOD-01', async () => {
    await expect(eliminar.ejecutar(99, gerente)).rejects.toMatchObject({ codigo: 'NO-ENCONTRADO' });
    await expect(eliminar.ejecutar(4, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    expect(existe(4)).toBe(true);
  });
});
