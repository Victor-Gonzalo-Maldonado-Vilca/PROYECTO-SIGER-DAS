import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Modulos, Rol } from '../../../dominio/seguridad/permisos';
import type { ServicioTokenJwt } from '../../seguridad/adaptadores';
import { crearApp } from '../app';
import type { CasosDeUso } from '../rutas';

const resumenOrden = vi.fn(async () => ({ orden: { id: 7 } }));
const tokens = {
  verificar: () => ({ id: 1, usuario: 'g', nombreCompleto: 'G', rol: Rol.GERENTE, modulos: [Modulos.ORDENES_SERVICIO] }),
} as unknown as ServicioTokenJwt;

describe('GET /api/conformidades/ordenes/:id', () => {
  let servidor: Server;
  let base: string;

  beforeAll(async () => {
    const casos = { consultarConformidades: { resumenOrden } } as unknown as CasosDeUso;
    servidor = crearApp(casos, tokens, '*').listen(0);
    await new Promise((listo) => servidor.once('listening', listo));
    base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api/conformidades/ordenes`;
  });
  afterAll(() => void servidor.close());
  beforeEach(() => resumenOrden.mockClear());

  const pedir = (id: string) => fetch(`${base}/${id}`, { headers: { authorization: 'Bearer x' } });

  it('pasa el id numérico al caso de uso', async () => {
    const r = await pedir('7');
    expect(r.status).toBe(200);
    expect(resumenOrden).toHaveBeenCalledWith(expect.anything(), 7);
  });

  it.each(['abc', '0', '-3', '1.5', '99999999999'])('rechaza el id %s con MSG-05 sin consultar', async (id) => {
    const r = await pedir(id);
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ codigo: 'MSG-05', mensaje: 'La orden de servicio no existe.', campo: 'ordenId' });
    expect(resumenOrden).not.toHaveBeenCalled();
  });
});
