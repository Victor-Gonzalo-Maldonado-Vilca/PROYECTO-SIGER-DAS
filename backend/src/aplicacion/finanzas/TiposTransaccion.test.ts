import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type {
  ConsultaTiposTransaccion,
  RepositorioTiposTransaccion,
} from '../../dominio/finanzas/repositorios';
import type { TipoTransaccionNegocio } from '../../dominio/finanzas/TipoTransaccionNegocio';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { ActualizarTipoTransaccion } from './ActualizarTipoTransaccion';
import { ConsultarTiposTransaccion } from './ConsultarTiposTransaccion';
import { EliminarTipoTransaccion } from './EliminarTipoTransaccion';
import { RegistrarTipoTransaccion } from './RegistrarTipoTransaccion';

class BaseFalsa {
  tipos: TipoTransaccionNegocio[] = [];
  enUso: number[] = [];
  auditoria: EntradaAuditoria[] = [];
}

// Confirma los cambios solo si el caso de uso termina sin error (COMMIT/ROLLBACK).
class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { tipos: this.bd.tipos.map((t) => ({ ...t })), auditoria: [...this.bd.auditoria] };
    const tiposTransaccion: RepositorioTiposTransaccion = {
      existeNombre: async (nombre, excluirId) =>
        tx.tipos.some((t) => t.id !== excluirId && t.nombre.toLowerCase() === nombre.toLowerCase()),
      registrar: async (d) => {
        const id = tx.tipos.length + 1;
        const codigo = `TTR-${String(id).padStart(4, '0')}`;
        tx.tipos.push({ ...d, id, codigo, fechaCreacion: new Date(), version: 1 });
        return { id, codigo };
      },
      bloquear: async (id) => {
        const t = tx.tipos.find((x) => x.id === id);
        return t ? { ...t } : null;
      },
      actualizar: async (id, d) => {
        const t = tx.tipos.find((x) => x.id === id)!;
        Object.assign(t, d, { version: t.version + 1 });
        return t.version;
      },
      tieneOperacionesActivas: async (id) => this.bd.enUso.includes(id),
      eliminar: async (id) => void (tx.tipos = tx.tipos.filter((t) => t.id !== id)),
    };
    const resultado = await trabajo({
      tiposTransaccion,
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
const gerente = usuario(Rol.GERENTE, [Modulos.FINANCIERO]);
const vendedor = usuario(Rol.VENDEDOR, [Modulos.VENTAS]);

const datos = { nombre: 'Alquiler de herramientas', descripcion: 'Cobro por préstamo', estado: 'ACTIVO' };

let bd: BaseFalsa;
let uow: UnidadDeTrabajoFalsa;

beforeEach(() => {
  bd = new BaseFalsa();
  uow = new UnidadDeTrabajoFalsa(bd);
});

const registrar = (entrada: Record<string, unknown> = datos, u = gerente) =>
  new RegistrarTipoTransaccion(uow).ejecutar(entrada, u);

describe('ILA-0008 Registrar tipo de transacción', () => {
  it('registra el tipo con auditoría (MSG-20)', async () => {
    const r = await registrar();
    expect(r).toMatchObject({ codigo: 'MSG-20', mensaje: 'El tipo de transacción ha sido registrado exitosamente.' });
    expect(bd.tipos[0]).toMatchObject(datos);
    expect(bd.auditoria[0]).toMatchObject({ accion: 'REGISTRAR_TIPO_TRANSACCION', usuarioId: 1 });
  });

  it.each([
    [
      { ...datos, nombre: '  ' },
      'MSG-17',
      'El campo Nombre del tipo de transacción es obligatorio. Por favor, complételo para continuar.',
    ],
    [{ ...datos, estado: '' }, 'MSG-19', 'Debe seleccionar un estado para el tipo de transacción antes de continuar.'],
    [{ ...datos, estado: 'OTRO' }, 'MSG-19', 'Debe seleccionar un estado para el tipo de transacción antes de continuar.'],
  ])('rechaza datos inválidos sin cambios (%#)', async (entrada, codigo, message) => {
    await expect(registrar(entrada)).rejects.toMatchObject({ codigo, message });
    expect(bd.tipos).toHaveLength(0);
    expect(bd.auditoria).toHaveLength(0);
  });

  it('rechaza un nombre repetido aunque cambien las mayúsculas (MSG-18)', async () => {
    await registrar();
    await expect(registrar({ ...datos, nombre: 'ALQUILER DE HERRAMIENTAS' })).rejects.toMatchObject({
      codigo: 'MSG-18',
      message: 'El tipo de transacción ingresado ya se encuentra registrado en el sistema. Por favor, ingrese un nombre diferente.',
    });
    expect(bd.tipos).toHaveLength(1);
    expect(bd.auditoria).toHaveLength(1);
  });

  it('niega el registro sin el módulo MOD-09', async () => {
    await expect(registrar(datos, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    expect(bd.tipos).toHaveLength(0);
  });
});

describe('ILA-0009 Consultar tipos de transacción', () => {
  const llamadas: unknown[] = [];
  const consulta: ConsultaTiposTransaccion = {
    listar: async (filtro) => {
      llamadas.push(filtro);
      return [];
    },
    detalle: async () => null,
  };

  it('normaliza los filtros de INP-12 y SEL-07', async () => {
    const caso = new ConsultarTiposTransaccion(consulta);
    await caso.listar(gerente, { nombre: '  venta ', estado: 'INACTIVO' });
    await caso.listar(gerente, { nombre: ' ', estado: 'x' });
    expect(llamadas).toEqual([
      { nombre: 'venta', estado: 'INACTIVO' },
      { nombre: undefined, estado: undefined },
    ]);
  });

  it('niega la consulta sin permiso e informa un detalle inexistente', async () => {
    const caso = new ConsultarTiposTransaccion(consulta);
    await expect(caso.listar(vendedor, {})).rejects.toBeInstanceOf(ErrorAutorizacion);
    await expect(caso.detalle(gerente, 9)).rejects.toMatchObject({ codigo: 'NO-ENCONTRADO' });
  });
});

describe('ILA-0010 Actualizar tipo de transacción', () => {
  const actualizar = (id: number, entrada: Record<string, unknown>, u = gerente) =>
    new ActualizarTipoTransaccion(uow).ejecutar(id, entrada, u);

  beforeEach(async () => {
    await registrar();
    await registrar({ ...datos, nombre: 'Venta de motos' });
  });

  it('actualiza conservando su propio nombre, con auditoría (MSG-40)', async () => {
    const r = await actualizar(1, { ...datos, estado: 'INACTIVO', version: 1 });
    expect(r).toMatchObject({
      codigo: 'MSG-40',
      mensaje: 'La información del tipo de transacción ha sido actualizada exitosamente.',
      version: 2,
    });
    expect(bd.tipos[0].estado).toBe('INACTIVO');
    expect(bd.auditoria.at(-1)).toMatchObject({ accion: 'ACTUALIZAR_TIPO_TRANSACCION', usuarioId: 1, entidadId: 1 });
  });

  it.each([
    [{ ...datos, nombre: '', version: 1 }, 'MSG-17'],
    [{ ...datos, nombre: 'venta de motos', version: 1 }, 'MSG-41'],
    [{ ...datos, estado: null, version: 1 }, 'MSG-19'],
    [{ ...datos, version: 7 }, 'TIPO-MODIFICADO'],
    [{ ...datos }, 'VAL-VERSION'],
  ])('rechaza sin cambios (%#)', async (entrada, codigo) => {
    await expect(actualizar(1, entrada)).rejects.toMatchObject({ codigo });
    expect(bd.tipos[0]).toMatchObject({ ...datos, version: 1 });
    expect(bd.auditoria).toHaveLength(2);
  });

  it('usa el texto literal de MSG-41', async () => {
    await expect(actualizar(1, { ...datos, nombre: 'Venta de motos', version: 1 })).rejects.toMatchObject({
      message: 'El nombre ingresado ya está registrado para otro tipo de transacción. Por favor, ingrese un nombre diferente.',
    });
  });

  it('niega la edición sin permiso e informa un tipo inexistente', async () => {
    await expect(actualizar(1, { ...datos, version: 1 }, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    await expect(actualizar(9, { ...datos, version: 1 })).rejects.toMatchObject({ codigo: 'NO-ENCONTRADO' });
  });
});

describe('ILA-0011 Eliminar tipo de transacción', () => {
  const caso = () => new EliminarTipoTransaccion(uow);
  const baja = { motivo: 'Registrado por error', observaciones: 'Prueba' };
  const enUso = 'El tipo de transacción no puede ser eliminado porque se encuentra asociado a operaciones comerciales activas en el sistema.';

  beforeEach(async () => {
    await registrar();
  });

  it('elimina y audita motivo y observaciones (MSG-43)', async () => {
    const r = await caso().ejecutar(1, baja, gerente);
    expect(r).toMatchObject({ codigo: 'MSG-43', mensaje: 'El tipo de transacción ha sido eliminado exitosamente del sistema.' });
    expect(bd.tipos).toHaveLength(0);
    expect(bd.auditoria.at(-1)).toMatchObject({
      accion: 'ELIMINAR_TIPO_TRANSACCION',
      motivo: 'Registrado por error',
      detalle: { observaciones: 'Prueba', nombre: datos.nombre },
    });
  });

  it.each([undefined, '', 'porque sí'])('exige un motivo del catálogo (MSG-32): %s', async (motivo) => {
    await expect(caso().ejecutar(1, { motivo }, gerente)).rejects.toMatchObject({
      codigo: 'MSG-32',
      message: 'Debe seleccionar el motivo de eliminación antes de continuar.',
    });
    expect(bd.tipos).toHaveLength(1);
    expect(bd.auditoria).toHaveLength(1);
  });

  it('bloquea un tipo en uso al seleccionar y al confirmar (MSG-44)', async () => {
    bd.enUso = [1];
    await expect(caso().verificar(1, gerente)).rejects.toMatchObject({ codigo: 'MSG-44', message: enUso });
    await expect(caso().ejecutar(1, baja, gerente)).rejects.toMatchObject({ codigo: 'MSG-44' });
    expect(bd.tipos).toHaveLength(1);
    expect(bd.auditoria).toHaveLength(1);
  });

  it('niega la baja sin permiso', async () => {
    await expect(caso().ejecutar(1, baja, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    expect(bd.tipos).toHaveLength(1);
  });
});
