import { describe, expect, it } from 'vitest';
import { EstadoOrden } from '../../dominio/ordenes/OrdenServicio';
import type { OrdenParaEdicion } from '../../dominio/ordenes/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { ActualizarOrdenServicio } from './ActualizarOrdenServicio';

const usuario: UsuarioAutenticado = { id: 3, usuario: 'm', nombreCompleto: 'Mecánico', rol: Rol.MECANICO, modulos: [Modulos.ORDENES_SERVICIO] };

const entrada = (extra: Record<string, unknown> = {}) => ({
  nombresCliente: 'Ana Pérez',
  telefono: '959123456',
  color: 'Rojo',
  modelo: 'CB190R',
  tipoServicio: 'MANTENIMIENTO',
  descripcion: 'Cambio de aceite',
  estado: 'RECEPCIONADO',
  version: 1,
  ...extra,
});

function armar(orden: Partial<OrdenParaEdicion> = {}) {
  const placas: string[] = [];
  const base: OrdenParaEdicion = {
    id: 7,
    nroOrden: 'ORD-2026-0007',
    estado: EstadoOrden.RECEPCIONADO,
    version: 1,
    clienteId: 1,
    motoId: 2,
    placa: '1234-AB',
    tieneConformidad: false,
    ...orden,
  };
  const uow: UnidadDeTrabajo = {
    ejecutar: async (trabajo) =>
      trabajo({
        ordenes: { bloquearParaEdicion: async () => base, actualizarDatos: async () => 2 },
        clientes: { actualizarContacto: async () => undefined },
        motos: { actualizarDescripcion: async () => undefined, actualizarPlaca: async (_id: number, p: string) => void placas.push(p) },
        historialOrden: { registrar: async () => undefined },
        auditoria: { registrar: async () => undefined },
      } as unknown as RepositoriosTransaccionales),
  };
  return { caso: new ActualizarOrdenServicio(uow), placas };
}

describe('ILA-0003 Editar la placa de la orden', () => {
  it('corrige la placa cuando la orden no tiene firmas', async () => {
    const { caso, placas } = armar();
    await caso.ejecutar(7, entrada({ placa: ' 5678-cd ' }), usuario);
    expect(placas).toEqual(['5678-CD']);
  });

  it('no toca la moto si la placa no cambia o no se envía', async () => {
    const { caso, placas } = armar();
    await caso.ejecutar(7, entrada({ placa: '1234-ab' }), usuario);
    await caso.ejecutar(7, entrada(), usuario);
    expect(placas).toEqual([]);
  });

  it('MSG-25 si la placa viene vacía o con formato inválido', async () => {
    const { caso } = armar();
    await expect(caso.ejecutar(7, entrada({ placa: '' }), usuario)).rejects.toMatchObject({ codigo: 'MSG-25' });
    await expect(caso.ejecutar(7, entrada({ placa: '??' }), usuario)).rejects.toMatchObject({ codigo: 'MSG-25' });
  });

  it('rechaza el cambio de placa si la orden tiene firma de conformidad', async () => {
    const { caso, placas } = armar({ tieneConformidad: true });
    await expect(caso.ejecutar(7, entrada({ placa: '5678-CD' }), usuario)).rejects.toMatchObject({ codigo: 'ORDEN-CON-FIRMAS' });
    expect(placas).toEqual([]);
    // el resto de los datos sí se pueden editar con la misma placa
    await expect(caso.ejecutar(7, entrada({ placa: '1234-AB' }), usuario)).resolves.toBeTruthy();
  });

  it('no edita nada si la orden está Entregado', async () => {
    const { caso } = armar({ estado: EstadoOrden.ENTREGADO });
    await expect(caso.ejecutar(7, entrada({ estado: 'ENTREGADO', placa: '5678-CD' }), usuario)).rejects.toMatchObject({ codigo: 'ORDEN-NO-EDITABLE' });
  });
});
