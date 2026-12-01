import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion, ErrorConflicto } from '../../dominio/compartido/errores';
import type { DatosFiscalesGuardados } from '../../dominio/fiscal/DatosFiscales';
import type { ConsultaDatosFiscales, RepositorioDatosFiscales } from '../../dominio/fiscal/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { ActualizarDatosFiscales } from './ActualizarDatosFiscales';
import { ConsultarDatosFiscales } from './ConsultarDatosFiscales';
import { EliminarDatosFiscales } from './EliminarDatosFiscales';
import { RegistrarDatosFiscales } from './RegistrarDatosFiscales';

class BaseFalsa {
  vigente: DatosFiscalesGuardados | null = null;
  auditoria: EntradaAuditoria[] = [];
  fallarAlActualizar = false;
}

// Confirma los cambios solo si el caso de uso termina sin error (COMMIT/ROLLBACK).
class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { vigente: this.bd.vigente ? structuredClone(this.bd.vigente) : null, auditoria: [...this.bd.auditoria] };
    const fiscales: RepositorioDatosFiscales = {
      bloquearVigente: async () => (tx.vigente ? structuredClone(tx.vigente) : null),
      existeRucActivo: async (ruc) => tx.vigente?.ruc === ruc,
      registrar: async (d) => {
        tx.vigente = { ...d, emisorId: 1, representanteId: 1, version: 1 };
        return { emisorId: 1, representanteId: 1 };
      },
      actualizar: async (_e, _r, d) => {
        if (this.bd.fallarAlActualizar) throw new Error('falla de BD');
        tx.vigente = { ...tx.vigente!, ...d, version: tx.vigente!.version + 1 };
        return tx.vigente.version;
      },
      darDeBaja: async () => void (tx.vigente = null),
    };
    const resultado = await trabajo({
      datosFiscales: fiscales,
      auditoria: { registrar: async (e) => void tx.auditoria.push(e) },
    } as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const usuario = (rol: Rol, modulos: UsuarioAutenticado['modulos']): UsuarioAutenticado => ({
  id: 1,
  usuario: rol.toLowerCase(),
  nombreCompleto: rol,
  rol,
  modulos,
});
const gerente = usuario(Rol.GERENTE, [Modulos.COMPROBANTES]);
const vendedor = usuario(Rol.VENDEDOR, [Modulos.COMPROBANTES]);

const datos = {
  razonSocial: 'Moto Repuestos Rider SRL',
  ruc: '20123456789',
  direccionFiscal: 'Av. Ejército 100, Arequipa',
  representante: { nombres: 'Luis Pérez', dni: '12345678', cargo: 'Gerente' },
};

let bd: BaseFalsa;
let uow: UnidadDeTrabajoFalsa;
beforeEach(() => {
  bd = new BaseFalsa();
  uow = new UnidadDeTrabajoFalsa(bd);
});

describe('ILA-0071 Registrar datos fiscales', () => {
  it('registra empresa y representante y audita', async () => {
    const r = await new RegistrarDatosFiscales(uow).ejecutar(datos, gerente);
    expect(r.emisorId).toBe(1);
    expect(bd.vigente?.ruc).toBe('20123456789');
    expect(bd.auditoria[0].accion).toBe('REGISTRAR_DATOS_FISCALES');
  });

  it.each([
    [{ ...datos, razonSocial: ' ' }, 'Error en el registro de datos fiscales: Campos incompletos'],
    [{ ...datos, ruc: '2012' }, 'Error en el registro de datos fiscales: RUC inválido'],
    [{ ...datos, representante: { ...datos.representante, dni: '123' } }, 'Error en el registro de datos fiscales: DNI inválido'],
  ])('rechaza datos inválidos sin cambios', async (entrada, mensaje) => {
    await expect(new RegistrarDatosFiscales(uow).ejecutar(entrada, gerente)).rejects.toMatchObject({
      codigo: 'MSG-01',
      message: mensaje,
    });
    expect(bd.vigente).toBeNull();
    expect(bd.auditoria).toHaveLength(0);
  });

  it('no permite un segundo registro vigente', async () => {
    await new RegistrarDatosFiscales(uow).ejecutar(datos, gerente);
    await expect(new RegistrarDatosFiscales(uow).ejecutar(datos, gerente)).rejects.toBeInstanceOf(ErrorConflicto);
  });

  it('solo el gerente', async () => {
    await expect(new RegistrarDatosFiscales(uow).ejecutar(datos, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
  });
});

describe('ILA-0072 Consultar datos fiscales', () => {
  const consulta = (b: BaseFalsa): ConsultaDatosFiscales => ({ vigente: async () => b.vigente });

  it('MSG-02 si no hay datos', async () => {
    const r = await new ConsultarDatosFiscales(consulta(bd)).ejecutar(gerente);
    expect(r).toEqual({ codigo: 'MSG-02', mensaje: 'No existen datos fiscales registrados', datos: null });
  });

  it('devuelve los datos vigentes', async () => {
    await new RegistrarDatosFiscales(uow).ejecutar(datos, gerente);
    const r = await new ConsultarDatosFiscales(consulta(bd)).ejecutar(gerente);
    expect(r.datos?.ruc).toBe(datos.ruc);
  });
});

describe('ILA-0073 Actualizar datos fiscales', () => {
  beforeEach(async () => {
    await new RegistrarDatosFiscales(uow).ejecutar(datos, gerente);
  });

  it('actualiza y sube la versión', async () => {
    const r = await new ActualizarDatosFiscales(uow).ejecutar({ ...datos, razonSocial: 'Nueva SAC', version: 1 }, gerente);
    expect(r.version).toBe(2);
    expect(bd.vigente?.razonSocial).toBe('Nueva SAC');
  });

  it('MSG-03 con motivo si el RUC es inválido', async () => {
    await expect(new ActualizarDatosFiscales(uow).ejecutar({ ...datos, ruc: 'abc', version: 1 }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-03',
      message: 'Error en la actualización de datos: RUC inválido',
    });
  });

  it('bloqueo optimista: versión vieja', async () => {
    await expect(new ActualizarDatosFiscales(uow).ejecutar({ ...datos, version: 0 }, gerente)).rejects.toBeInstanceOf(ErrorConflicto);
  });

  it('un error de BD no deja cambios', async () => {
    bd.fallarAlActualizar = true;
    await expect(new ActualizarDatosFiscales(uow).ejecutar({ ...datos, razonSocial: 'X', version: 1 }, gerente)).rejects.toThrow();
    expect(bd.vigente?.razonSocial).toBe(datos.razonSocial);
  });

  it('falla con MSG-02 si no hay datos', async () => {
    bd.vigente = null;
    await expect(new ActualizarDatosFiscales(uow).ejecutar({ ...datos, version: 1 }, gerente)).rejects.toMatchObject({ codigo: 'MSG-02' });
  });
});

describe('ILA-0074 Eliminar datos fiscales', () => {
  it('da de baja y audita', async () => {
    await new RegistrarDatosFiscales(uow).ejecutar(datos, gerente);
    const r = await new EliminarDatosFiscales(uow).ejecutar(gerente);
    expect(r.mensaje).toContain('correctamente');
    expect(bd.vigente).toBeNull();
    expect(bd.auditoria.map((a) => a.accion)).toContain('ELIMINAR_DATOS_FISCALES');
  });

  it('sin datos vigentes: MSG-02', async () => {
    await expect(new EliminarDatosFiscales(uow).ejecutar(gerente)).rejects.toMatchObject({ codigo: 'MSG-02' });
  });
});
