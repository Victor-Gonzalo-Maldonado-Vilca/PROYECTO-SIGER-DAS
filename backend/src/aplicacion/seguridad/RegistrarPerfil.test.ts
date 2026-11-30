import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type { ModuloCatalogo } from '../../dominio/seguridad/Perfil';
import type { NuevoPerfil, RepositorioPerfiles } from '../../dominio/seguridad/repositorios';
import { Modulos, Rol, type CodigoModulo, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { RegistrarPerfil } from './RegistrarPerfil';

const modulo = (codigo: CodigoModulo, esFinanciero = false): ModuloCatalogo => ({
  codigo,
  nombre: codigo,
  esFinanciero,
  soloGerente: esFinanciero || codigo === Modulos.SEGURIDAD,
});

class BaseFalsa {
  catalogo = [
    modulo(Modulos.SEGURIDAD),
    modulo(Modulos.ORDENES_SERVICIO),
    modulo(Modulos.INVENTARIO),
    modulo(Modulos.PERSONAL, true),
    modulo(Modulos.FINANCIERO, true),
  ];
  perfiles: Array<NuevoPerfil & { id: number; codigo: string }> = [
    { id: 1, codigo: 'PRF-01', nombre: 'Gerente', rol: Rol.GERENTE, descripcion: null, modulos: [Modulos.SEGURIDAD] },
  ];
  auditoria: EntradaAuditoria[] = [];
}

class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { perfiles: [...this.bd.perfiles], auditoria: [...this.bd.auditoria] };
    const perfiles: RepositorioPerfiles = {
      catalogoModulos: async () => this.bd.catalogo,
      existeNombre: async (n) => tx.perfiles.some((p) => p.nombre.toLowerCase() === n.toLowerCase()),
      registrar: async (p) => {
        const id = tx.perfiles.length + 1;
        const codigo = `PRF-${String(id).padStart(2, '0')}`;
        tx.perfiles.push({ ...p, id, codigo });
        return { id, codigo };
      },
    };
    const resultado = await trabajo({
      perfiles,
      auditoria: { registrar: async (e) => void tx.auditoria.push(e) },
    } as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const gerente: UsuarioAutenticado = { id: 1, usuario: 'gerente', nombreCompleto: 'G', rol: Rol.GERENTE, modulos: [Modulos.SEGURIDAD] };
const vendedor: UsuarioAutenticado = { ...gerente, id: 2, rol: Rol.VENDEDOR, modulos: [Modulos.VENTAS] };

let bd: BaseFalsa;
let registrar: RegistrarPerfil;
const datos = (cambios: Record<string, unknown> = {}) => ({
  nombre: 'Mecánico jefe',
  rol: 'MECANICO',
  descripcion: 'Jefe de taller',
  modulos: [Modulos.ORDENES_SERVICIO, Modulos.INVENTARIO],
  ...cambios,
});

beforeEach(() => {
  bd = new BaseFalsa();
  registrar = new RegistrarPerfil(new UnidadDeTrabajoFalsa(bd));
});

describe('ILA-0031 Registrar perfil de permisos', () => {
  it('registra el perfil con sus módulos, responde MSG-97 y lo audita', async () => {
    const r = await registrar.ejecutar(datos(), gerente);
    expect(r).toEqual({
      codigo: 'MSG-97',
      mensaje: 'El perfil de permisos ha sido registrado exitosamente en el sistema.',
      perfilId: 2,
      codigoPerfil: 'PRF-02',
    });
    expect(bd.perfiles[1]).toMatchObject({ nombre: 'Mecánico jefe', rol: Rol.MECANICO, modulos: ['MOD-02', 'MOD-03'] });
    expect(bd.auditoria[0]).toMatchObject({ accion: 'REGISTRAR_PERFIL', entidadId: 2, detalle: { ilacion: 'ILA-0031' } });
  });

  it('MSG-94 con el nombre del campo vacío', async () => {
    await expect(registrar.ejecutar(datos({ nombre: '  ' }), gerente)).rejects.toMatchObject({
      codigo: 'MSG-94',
      campo: 'nombre',
      message: 'El campo Nombre del Perfil es obligatorio. Por favor, complételo para continuar.',
    });
    await expect(registrar.ejecutar(datos({ rol: '' }), gerente)).rejects.toMatchObject({ codigo: 'MSG-94', campo: 'rol' });
  });

  it('MSG-95 sin módulos', async () => {
    await expect(registrar.ejecutar(datos({ modulos: [] }), gerente)).rejects.toMatchObject({ codigo: 'MSG-95' });
  });

  it('MSG-96 con un nombre ya registrado, sin distinguir mayúsculas', async () => {
    await expect(registrar.ejecutar(datos({ nombre: 'GERENTE', rol: 'GERENTE' }), gerente)).rejects.toMatchObject({
      codigo: 'MSG-96',
    });
    expect(bd.perfiles).toHaveLength(1);
  });

  it('RN-SEG-12: un rol distinto de Gerente no recibe módulos financieros', async () => {
    await expect(registrar.ejecutar(datos({ modulos: [Modulos.PERSONAL] }), gerente)).rejects.toMatchObject({
      codigo: 'FINANCIERO-SOLO-GERENTE',
      message: 'Los módulos financieros solo pueden habilitarse para el rol Gerente.',
    });
  });

  it('MOD-01 solo para el rol Gerente', async () => {
    await expect(registrar.ejecutar(datos({ modulos: [Modulos.SEGURIDAD] }), gerente)).rejects.toMatchObject({
      codigo: 'SEGURIDAD-SOLO-GERENTE',
    });
  });

  it('el rol Gerente puede recibir todos los módulos', async () => {
    const todos = bd.catalogo.map((m) => m.codigo);
    await registrar.ejecutar(datos({ nombre: 'Gerente adjunto', rol: 'GERENTE', modulos: todos }), gerente);
    expect(bd.perfiles[1].modulos).toEqual(todos);
  });

  it('rechaza un rol fuera del catálogo o un módulo inexistente', async () => {
    await expect(registrar.ejecutar(datos({ rol: 'CAJERO' }), gerente)).rejects.toMatchObject({ codigo: 'VAL-PERFIL' });
    await expect(registrar.ejecutar(datos({ modulos: ['MOD-99'] }), gerente)).rejects.toMatchObject({ codigo: 'VAL-PERFIL' });
  });

  it('exige el módulo MOD-01', async () => {
    await expect(registrar.ejecutar(datos(), vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    expect(bd.perfiles).toHaveLength(1);
  });
});
