import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion, ErrorConflicto } from '../../dominio/compartido/errores';
import type { DetalleEmpleado } from '../../dominio/personal/Empleado';
import type { RepositorioPersonal } from '../../dominio/personal/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { EliminarEmpleado } from './EliminarEmpleado';

// Base falsa: los cambios solo se confirman si el caso de uso termina sin error (COMMIT/ROLLBACK).
class BaseFalsa {
  empleados: DetalleEmpleado[] = [
    {
      id: 1,
      codigo: 'EMP-0001',
      nombreCompleto: 'Ana Quispe',
      dni: '45678912',
      cargo: 'Mecánico de Taller',
      rol: Rol.MECANICO,
      direccion: 'Av. Ejército 101',
      telefono: '959111222',
      sueldo: 1500,
      version: 1,
    },
  ];
  referencias: Record<number, string[]> = {};
  auditoria: EntradaAuditoria[] = [];
}

class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = { empleados: [...this.bd.empleados], auditoria: [...this.bd.auditoria] };
    const personal: Partial<RepositorioPersonal> = {
      bloquear: async (id) => tx.empleados.find((e) => e.id === id) ?? null,
      referencias: async (id) => this.bd.referencias[id] ?? [],
      eliminar: async (id) => {
        tx.empleados = tx.empleados.filter((e) => e.id !== id);
      },
    };
    const resultado = await trabajo({
      personal: personal as RepositorioPersonal,
      auditoria: { registrar: async (e) => void tx.auditoria.push(e) },
    } as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

const gerente: UsuarioAutenticado = { id: 1, usuario: 'gerente', nombreCompleto: 'G', rol: Rol.GERENTE, modulos: [Modulos.PERSONAL] };
const vendedor: UsuarioAutenticado = { ...gerente, rol: Rol.VENDEDOR, modulos: [Modulos.VENTAS] };

let bd: BaseFalsa;
let eliminar: EliminarEmpleado;

beforeEach(() => {
  bd = new BaseFalsa();
  eliminar = new EliminarEmpleado(new UnidadDeTrabajoFalsa(bd));
});

describe('ILA-0030 Eliminar empleado', () => {
  it('elimina al empleado, conserva sus datos en la auditoría y responde MSG-93', async () => {
    const r = await eliminar.ejecutar(1, gerente);
    expect(r).toEqual({
      codigo: 'MSG-93',
      mensaje: 'El registro del empleado ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse.',
    });
    expect(bd.empleados).toHaveLength(0);
    expect(bd.auditoria[0]).toMatchObject({
      accion: 'ELIMINAR_EMPLEADO',
      entidadId: 1,
      detalle: { dni: '45678912', nombreCompleto: 'Ana Quispe' },
    });
  });

  it('no elimina si tiene registros asociados (RN-PER-05)', async () => {
    bd.referencias[1] = ['órdenes de servicio'];
    const intento = eliminar.ejecutar(1, gerente);
    await expect(intento).rejects.toBeInstanceOf(ErrorConflicto);
    await expect(intento).rejects.toMatchObject({
      codigo: 'EMPLEADO-CON-REFERENCIAS',
      message:
        'No es posible eliminar al empleado: existen registros asociados (órdenes de servicio u otras referencias) que impiden la baja.',
    });
    expect(bd.empleados).toHaveLength(1);
    expect(bd.auditoria).toHaveLength(0);
  });

  it('empleado inexistente o ya eliminado', async () => {
    await eliminar.ejecutar(1, gerente);
    await expect(eliminar.ejecutar(1, gerente)).rejects.toMatchObject({ codigo: 'NO-ENCONTRADO' });
  });

  it('exige el permiso del módulo MOD-07', async () => {
    await expect(eliminar.ejecutar(1, vendedor)).rejects.toBeInstanceOf(ErrorAutorizacion);
    expect(bd.empleados).toHaveLength(1);
  });
});
