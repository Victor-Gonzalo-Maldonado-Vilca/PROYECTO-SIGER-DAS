import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import type { Proveedor } from '../../dominio/proveedores/Proveedor';
import type { ConsultaProveedores, FilaProveedor, RepositorioProveedores } from '../../dominio/proveedores/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { ActualizarProveedor } from './ActualizarProveedor';
import { ConsultarProveedores } from './ConsultarProveedores';
import { EliminarProveedor } from './EliminarProveedor';
import { RegistrarProveedor } from './RegistrarProveedor';

class BaseFalsa {
  proveedores: Proveedor[] = [];
  rubros = [1, 2];
  conOperaciones: number[] = [];
  auditoria: EntradaAuditoria[] = [];
}

// Confirma los cambios solo si el caso de uso termina sin error (COMMIT/ROLLBACK).
class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { proveedores: this.bd.proveedores.map((p) => ({ ...p })), auditoria: [...this.bd.auditoria] };
    const proveedores: Partial<RepositorioProveedores> = {
      tieneOperacionesActivas: async (id) => this.bd.conOperaciones.includes(id),
      eliminar: async (id) => void (tx.proveedores = tx.proveedores.filter((p) => p.id !== id)),
      existeRuc: async (ruc) => tx.proveedores.some((p) => p.ruc === ruc),
      existeRubro: async (id) => this.bd.rubros.includes(id),
      registrar: async (d) => {
        const id = tx.proveedores.length + 1;
        const codigo = `PRV-${String(id).padStart(4, '0')}`;
        tx.proveedores.push({ ...d, id, codigo, precioCosto: null, precioVenta: null, version: 1 });
        return { id, codigo };
      },
      bloquear: async (id) => {
        const p = tx.proveedores.find((x) => x.id === id);
        return p ? { ...p } : null;
      },
      actualizar: async (id, d) => {
        const p = tx.proveedores.find((x) => x.id === id)!;
        Object.assign(p, d, { version: p.version + 1 });
        return p.version;
      },
    };
    const resultado = await trabajo({
      proveedores: proveedores as RepositorioProveedores,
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
const gerente = usuario(Rol.GERENTE, [Modulos.PROVEEDORES]);
const vendedor = usuario(Rol.VENDEDOR, [Modulos.VENTAS]);

const datos = {
  nombre: 'Repuestos del Sur SAC',
  ruc: '20456789123',
  direccion: 'Av. Parra 120',
  rubroId: 1,
  contacto: 'Ana Quispe',
  telefono: '054 223344',
  correo: 'ventas@delsur.pe',
};

let bd: BaseFalsa;
let uow: UnidadDeTrabajoFalsa;

beforeEach(() => {
  bd = new BaseFalsa();
  uow = new UnidadDeTrabajoFalsa(bd);
});

const sinCambios = () => {
  expect(bd.proveedores).toHaveLength(0);
  expect(bd.auditoria).toHaveLength(0);
};

describe('ILA-0023 Registrar proveedor', () => {
  const registrar = (entrada: Record<string, unknown>, u = gerente) => new RegistrarProveedor(uow).ejecutar(entrada, u);

  it('registra, audita y responde MSG-77', async () => {
    const r = await registrar(datos);
    expect(r).toEqual({
      codigo: 'MSG-77',
      mensaje: 'El proveedor ha sido registrado exitosamente en el sistema.',
      proveedorId: 1,
      codigoProveedor: 'PRV-0001',
    });
    expect(bd.proveedores[0]).toMatchObject(datos);
    expect(bd.auditoria[0]).toMatchObject({ accion: 'REGISTRAR_PROVEEDOR', entidadId: 1 });
  });

  it('acepta teléfono y correo vacíos', async () => {
    await registrar({ ...datos, telefono: '', correo: undefined });
    expect(bd.proveedores[0]).toMatchObject({ telefono: null, correo: null });
  });

  it.each([
    ['nombre', 'Nombre del Proveedor'],
    ['ruc', 'RUC'],
    ['direccion', 'Dirección'],
    ['rubroId', 'Rubro'],
    ['contacto', 'Nombre de Contacto'],
  ])('exige %s con MSG-74', async (campo, etiqueta) => {
    await expect(registrar({ ...datos, [campo]: '  ' })).rejects.toMatchObject({
      codigo: 'MSG-74',
      message: `El campo ${etiqueta} es obligatorio. Por favor, complételo para continuar.`,
      campo,
    });
    sinCambios();
  });

  it.each(['2045678912', '204567891234', '20-45678912', '20456 78912', '2045678912A'])(
    'rechaza el RUC %s con MSG-75',
    async (ruc) => {
      await expect(registrar({ ...datos, ruc })).rejects.toMatchObject({
        codigo: 'MSG-75',
        message:
          'El RUC ingresado no es válido. Debe contener exactamente 11 dígitos numéricos sin espacios ni caracteres especiales.',
        campo: 'ruc',
      });
      sinCambios();
    },
  );

  it('rechaza un RUC ya registrado con MSG-76', async () => {
    await registrar(datos);
    await expect(registrar({ ...datos, nombre: 'Otro' })).rejects.toMatchObject({
      codigo: 'MSG-76',
      message:
        'El proveedor con el RUC ingresado ya se encuentra registrado en el sistema. No es posible crear un registro duplicado.',
      campo: 'ruc',
    });
    expect(bd.proveedores).toHaveLength(1);
    expect(bd.auditoria).toHaveLength(1);
  });

  it('rechaza un rubro que no está en el catálogo', async () => {
    await expect(registrar({ ...datos, rubroId: 99 })).rejects.toMatchObject({ campo: 'rubroId' });
    sinCambios();
  });

  it('exige permiso sobre MOD-06', async () => {
    await expect(registrar(datos, vendedor)).rejects.toThrow(ErrorAutorizacion);
    sinCambios();
  });
});

describe('ILA-0024 Consultar proveedor', () => {
  const fila: FilaProveedor = {
    ...datos,
    id: 1,
    codigo: 'PRV-0001',
    rubro: 'Repuestos',
    precioCosto: null,
    precioVenta: null,
    version: 1,
  };
  let criterios: Array<string | undefined>;
  let consultar: ConsultarProveedores;

  beforeEach(() => {
    criterios = [];
    const consulta: ConsultaProveedores = {
      listar: async (texto) => (criterios.push(texto), [fila]),
      detalle: async (id) => (id === 1 ? fila : null),
      rubros: async () => [{ id: 1, nombre: 'Repuestos' }],
    };
    consultar = new ConsultarProveedores(consulta);
  });

  it('lista todo y busca con el criterio sin espacios', async () => {
    expect(await consultar.listar(gerente)).toEqual([fila]);
    await consultar.listar(gerente, '  sur  ');
    await consultar.listar(gerente, '   ');
    expect(criterios).toEqual([undefined, 'sur', undefined]);
  });

  it('devuelve el detalle y el catálogo de rubros', async () => {
    expect(await consultar.detalle(gerente, 1)).toEqual(fila);
    expect(await consultar.rubros(gerente)).toEqual([{ id: 1, nombre: 'Repuestos' }]);
  });

  it('informa un proveedor inexistente', async () => {
    await expect(consultar.detalle(gerente, 9)).rejects.toMatchObject({
      codigo: 'NO-ENCONTRADO',
      message: 'El proveedor seleccionado no existe en el sistema.',
    });
  });

  it('exige permiso sobre MOD-06', async () => {
    await expect(consultar.listar(vendedor)).rejects.toThrow(ErrorAutorizacion);
    await expect(consultar.detalle(vendedor, 1)).rejects.toThrow(ErrorAutorizacion);
    await expect(consultar.rubros(vendedor)).rejects.toThrow(ErrorAutorizacion);
  });
});

describe('ILA-0025 Actualizar proveedor', () => {
  const cambios = {
    direccion: 'Av. Ejército 500',
    rubroId: 2,
    contacto: 'Luis Mamani',
    telefono: '',
    correo: 'luis@delsur.pe',
    precioCosto: '10.50',
    precioVenta: 15,
    version: 1,
  };
  const actualizar = (entrada: Record<string, unknown>, id = 1, u = gerente) =>
    new ActualizarProveedor(uow).ejecutar(id, entrada, u);

  beforeEach(async () => {
    await new RegistrarProveedor(uow).ejecutar(datos, gerente);
  });

  const sinActualizar = () => {
    expect(bd.proveedores[0]).toMatchObject({ direccion: datos.direccion, version: 1 });
    expect(bd.auditoria).toHaveLength(1);
  };

  it('actualiza los editables, audita y responde MSG-82', async () => {
    const r = await actualizar(cambios);
    expect(r).toEqual({
      codigo: 'MSG-82',
      mensaje: 'Los datos del proveedor han sido actualizados exitosamente.',
      proveedorId: 1,
      version: 2,
    });
    expect(bd.proveedores[0]).toMatchObject({
      direccion: 'Av. Ejército 500',
      rubroId: 2,
      contacto: 'Luis Mamani',
      telefono: null,
      precioCosto: 10.5,
      precioVenta: 15,
    });
    expect(bd.auditoria[1].accion).toBe('ACTUALIZAR_PROVEEDOR');
  });

  it('no modifica nombre ni RUC', async () => {
    await actualizar({ ...cambios, nombre: 'Otro', ruc: '20999999999' });
    expect(bd.proveedores[0]).toMatchObject({ nombre: datos.nombre, ruc: datos.ruc });
  });

  it('admite precios vacíos', async () => {
    await actualizar({ ...cambios, precioCosto: '', precioVenta: null });
    expect(bd.proveedores[0]).toMatchObject({ precioCosto: null, precioVenta: null });
  });

  it.each([
    ['direccion', 'Dirección'],
    ['rubroId', 'Rubro'],
    ['contacto', 'Nombre de Contacto'],
  ])('exige %s con MSG-74', async (campo, etiqueta) => {
    await expect(actualizar({ ...cambios, [campo]: '' })).rejects.toMatchObject({
      codigo: 'MSG-74',
      message: `El campo ${etiqueta} es obligatorio. Por favor, complételo para continuar.`,
      campo,
    });
    sinActualizar();
  });

  it.each(['0', '-1', 'abc', '0.001', '10000000000'])('rechaza el precio de costo %s con MSG-80', async (precioCosto) => {
    await expect(actualizar({ ...cambios, precioCosto })).rejects.toMatchObject({
      codigo: 'MSG-80',
      message: 'El precio de costo ingresado no es válido. Debe ser un valor numérico positivo mayor a cero.',
      campo: 'precioCosto',
    });
    sinActualizar();
  });

  it.each([
    ['10.50', '10.50'],
    ['10.50', '9'],
    ['10.50', 'abc'],
    ['', '15'],
  ])('con costo "%s" rechaza la venta %s con MSG-81', async (precioCosto, precioVenta) => {
    await expect(actualizar({ ...cambios, precioCosto, precioVenta })).rejects.toMatchObject({
      codigo: 'MSG-81',
      message:
        'El precio de venta debe ser mayor al precio de costo para garantizar un margen de utilidad positivo en la operación comercial.',
      campo: 'precioVenta',
    });
    sinActualizar();
  });

  it('no sobrescribe cambios de otro usuario ni acepta una petición sin versión', async () => {
    await expect(actualizar({ ...cambios, version: 7 })).rejects.toMatchObject({ codigo: 'PROVEEDOR-MODIFICADO' });
    await expect(actualizar({ ...cambios, version: undefined })).rejects.toMatchObject({ codigo: 'VAL-VERSION' });
    sinActualizar();
  });

  it('informa un proveedor inexistente y exige permiso', async () => {
    await expect(actualizar(cambios, 9)).rejects.toMatchObject({ codigo: 'NO-ENCONTRADO' });
    await expect(actualizar(cambios, 1, vendedor)).rejects.toThrow(ErrorAutorizacion);
    sinActualizar();
  });
});

describe('ILA-0026 Eliminar proveedor', () => {
  const bloqueo = {
    codigo: 'MSG-83',
    message:
      'No es posible eliminar el proveedor seleccionado porque registra operaciones activas asociadas en el sistema. Por favor, finalice o cancele dichas operaciones antes de proceder con la baja del proveedor.',
  };
  let eliminar: EliminarProveedor;

  beforeEach(async () => {
    await new RegistrarProveedor(uow).ejecutar(datos, gerente);
    eliminar = new EliminarProveedor(uow);
  });

  it('verifica dependencias sin borrar y devuelve nombre y RUC para confirmar', async () => {
    expect(await eliminar.verificar(1, gerente)).toEqual({ id: 1, nombre: datos.nombre, ruc: datos.ruc });
    expect(bd.proveedores).toHaveLength(1);
    expect(bd.auditoria).toHaveLength(1);
  });

  it('elimina, audita y responde MSG-84', async () => {
    expect(await eliminar.ejecutar(1, gerente)).toEqual({
      codigo: 'MSG-84',
      mensaje: 'El proveedor ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse.',
      proveedorId: 1,
    });
    expect(bd.proveedores).toHaveLength(0);
    expect(bd.auditoria[1]).toMatchObject({ accion: 'ELIMINAR_PROVEEDOR', entidadId: 1 });
  });

  it('con operaciones activas rechaza con MSG-83 sin borrar', async () => {
    bd.conOperaciones = [1];
    await expect(eliminar.verificar(1, gerente)).rejects.toMatchObject(bloqueo);
    await expect(eliminar.ejecutar(1, gerente)).rejects.toMatchObject(bloqueo);
    expect(bd.proveedores).toHaveLength(1);
    expect(bd.auditoria).toHaveLength(1);
  });

  it('informa un proveedor inexistente y exige permiso', async () => {
    await expect(eliminar.ejecutar(9, gerente)).rejects.toMatchObject({ codigo: 'NO-ENCONTRADO' });
    await expect(eliminar.ejecutar(1, vendedor)).rejects.toThrow(ErrorAutorizacion);
    await expect(eliminar.verificar(1, vendedor)).rejects.toThrow(ErrorAutorizacion);
    expect(bd.proveedores).toHaveLength(1);
  });
});
