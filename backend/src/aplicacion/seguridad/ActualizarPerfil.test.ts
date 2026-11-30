import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type { ModuloCatalogo, PerfilBloqueado } from '../../dominio/seguridad/Perfil';
import type { RepositorioPerfiles } from '../../dominio/seguridad/repositorios';
import { Modulos, Rol, type CodigoModulo, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { ActualizarPerfil } from './ActualizarPerfil';

const modulo = (codigo: CodigoModulo, esFinanciero = false): ModuloCatalogo => ({
  codigo,
  nombre: codigo,
  esFinanciero,
  soloGerente: esFinanciero || codigo === Modulos.SEGURIDAD,
});

// Perfil 1 y 3 = Gerente con MOD-01; perfil 2 = Vendedor. cuentasActivas: cuentas activas por perfil.
class BaseFalsa {
  catalogo = [modulo(Modulos.SEGURIDAD), modulo(Modulos.ORDENES_SERVICIO), modulo(Modulos.INVENTARIO), modulo(Modulos.PERSONAL, true)];
  perfiles: PerfilBloqueado[] = [
    { id: 1, codigo: 'PRF-01', nombre: 'Gerente', rol: Rol.GERENTE, descripcion: null, modulos: ['MOD-01', 'MOD-02', 'MOD-07'], version: 1 },
    { id: 2, codigo: 'PRF-02', nombre: 'Vendedor', rol: Rol.VENDEDOR, descripcion: 'Ventas', modulos: ['MOD-03'], version: 4 },
    { id: 3, codigo: 'PRF-03', nombre: 'Gerente adjunto', rol: Rol.GERENTE, descripcion: null, modulos: ['MOD-01'], version: 1 },
  ];
  cuentasActivas: Record<number, number> = { 1: 1, 2: 2, 3: 1 };
  auditoria: EntradaAuditoria[] = [];
}

class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { perfiles: this.bd.perfiles.map((p) => ({ ...p })), auditoria: [...this.bd.auditoria] };
    const perfiles: Partial<RepositorioPerfiles> = {
      catalogoModulos: async () => this.bd.catalogo,
      existeNombre: async (n, excepto) =>
        tx.perfiles.some((p) => p.id !== excepto && p.nombre.toLowerCase() === n.toLowerCase()),
      bloquearPerfilesConSeguridad: async () => tx.perfiles.filter((p) => p.modulos.includes('MOD-01')).map((p) => p.id),
      bloquearPerfil: async (id) => {
        const p = tx.perfiles.find((x) => x.id === id);
        return p ? { ...p } : null;
      },
      contarCuentasActivas: async (ids) => ids.reduce((t, id) => t + (this.bd.cuentasActivas[id] ?? 0), 0),
      actualizar: async (id, nombre, descripcion, modulos) => {
        const p = tx.perfiles.find((x) => x.id === id)!;
        Object.assign(p, { nombre, descripcion, modulos, version: p.version + 1 });
        return p.version;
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
let actualizar: ActualizarPerfil;
const perfil = (id: number) => bd.perfiles.find((p) => p.id === id)!;

beforeEach(() => {
  bd = new BaseFalsa();
  actualizar = new ActualizarPerfil(new UnidadDeTrabajoFalsa(bd));
});

describe('ILA-0033 Actualizar perfil de permisos', () => {
  it('actualiza nombre, descripción y módulos sin tocar el rol, responde MSG-100 con la nueva versión y lo audita', async () => {
    const r = await actualizar.ejecutar(
      2,
      { nombre: 'Vendedor mostrador', descripcion: 'Caja', modulos: ['MOD-02', 'MOD-03'], rol: 'GERENTE', version: 4 },
      gerente,
    );
    expect(r).toEqual({
      codigo: 'MSG-100',
      mensaje: 'El perfil de permisos ha sido actualizado exitosamente. Los cambios serán aplicados a todos los usuarios asociados a este rol.',
      version: 5,
    });
    expect(perfil(2)).toMatchObject({ nombre: 'Vendedor mostrador', rol: Rol.VENDEDOR, modulos: ['MOD-02', 'MOD-03'] });
    expect(bd.auditoria[0]).toMatchObject({
      accion: 'ACTUALIZAR_PERFIL',
      entidadId: 2,
      detalle: { ilacion: 'ILA-0033', modulosAnteriores: ['MOD-03'], modulosNuevos: ['MOD-02', 'MOD-03'] },
    });
  });

  it('MSG-94 con el nombre vacío y MSG-95 sin módulos', async () => {
    await expect(actualizar.ejecutar(2, { nombre: ' ', modulos: ['MOD-03'], version: 4 }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-94',
      message: 'El campo Nombre del Perfil es obligatorio. Por favor, complételo para continuar.',
    });
    await expect(actualizar.ejecutar(2, { nombre: 'Vendedor', modulos: [], version: 4 }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-95',
      message: 'Debe habilitar al menos un módulo para el perfil de permisos. Un perfil sin módulos asignados no puede ser guardado.',
    });
  });

  it('MSG-96 con el nombre de otro perfil; conservar el propio nombre está permitido', async () => {
    await expect(actualizar.ejecutar(2, { nombre: 'GERENTE', modulos: ['MOD-03'], version: 4 }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-96',
    });
    await actualizar.ejecutar(2, { nombre: 'VENDEDOR', modulos: ['MOD-03'], version: 4 }, gerente);
    expect(perfil(2).nombre).toBe('VENDEDOR');
  });

  it('PERFIL-MODIFICADO si otro usuario guardó antes (versión distinta)', async () => {
    await expect(actualizar.ejecutar(2, { nombre: 'Vendedor', modulos: ['MOD-03'], version: 3 }, gerente)).rejects.toMatchObject({
      codigo: 'PERFIL-MODIFICADO',
    });
    expect(perfil(2).version).toBe(4);
  });

  it('un rol distinto de Gerente no recibe módulos financieros ni MOD-01', async () => {
    await expect(actualizar.ejecutar(2, { nombre: 'Vendedor', modulos: ['MOD-07'], version: 4 }, gerente)).rejects.toMatchObject({
      codigo: 'FINANCIERO-SOLO-GERENTE',
    });
    await expect(actualizar.ejecutar(2, { nombre: 'Vendedor', modulos: ['MOD-01'], version: 4 }, gerente)).rejects.toMatchObject({
      codigo: 'SEGURIDAD-SOLO-GERENTE',
    });
  });

  it('quita MOD-01 si otro perfil con MOD-01 tiene cuentas activas', async () => {
    await actualizar.ejecutar(1, { nombre: 'Gerente', modulos: ['MOD-02'], version: 1 }, gerente);
    expect(perfil(1).modulos).toEqual(['MOD-02']);
  });

  it('no quita MOD-01 si ninguna otra cuenta activa conservaría el acceso a Seguridad', async () => {
    bd.cuentasActivas[3] = 0;
    await expect(actualizar.ejecutar(1, { nombre: 'Gerente', modulos: ['MOD-02'], version: 1 }, gerente)).rejects.toMatchObject({
      codigo: 'SIN-ACCESO-SEGURIDAD',
    });
    expect(perfil(1).modulos).toContain('MOD-01');
  });

  it('perfil inexistente y permiso MOD-01', async () => {
    await expect(actualizar.ejecutar(99, { nombre: 'X', modulos: ['MOD-02'], version: 1 }, gerente)).rejects.toMatchObject({
      codigo: 'NO-ENCONTRADO',
    });
    await expect(actualizar.ejecutar(2, { nombre: 'X', modulos: ['MOD-03'], version: 4 }, vendedor)).rejects.toBeInstanceOf(
      ErrorAutorizacion,
    );
  });
});
