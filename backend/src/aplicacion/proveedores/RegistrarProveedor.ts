import { errorRubroInexistente, errorRucDuplicado, validarRegistroProveedor } from '../../dominio/proveedores/Proveedor';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

export interface ResultadoRegistroProveedor {
  codigo: 'MSG-77';
  mensaje: string;
  proveedorId: number;
  codigoProveedor: string;
}

/** ILA-0023 Registrar Proveedor; el UNIQUE del RUC cubre dos registros simultáneos. */
export class RegistrarProveedor {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(
    entrada: Record<string, unknown>,
    usuarioSesion: UsuarioAutenticado | undefined,
  ): Promise<ResultadoRegistroProveedor> {
    const usuario = autorizar(usuarioSesion, Modulos.PROVEEDORES);
    const datos = validarRegistroProveedor(entrada);

    return this.uow.ejecutar(async (r) => {
      if (await r.proveedores.existeRuc(datos.ruc)) throw errorRucDuplicado();
      if (!(await r.proveedores.existeRubro(datos.rubroId))) throw errorRubroInexistente();
      const { id, codigo } = await r.proveedores.registrar(datos);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'REGISTRAR_PROVEEDOR',
        entidad: 'Tab_proveedor',
        entidadId: id,
        detalle: { casoDeUso: 'ILA-0023', ruc: datos.ruc },
      });
      return {
        codigo: 'MSG-77',
        mensaje: 'El proveedor ha sido registrado exitosamente en el sistema.',
        proveedorId: id,
        codigoProveedor: codigo,
      };
    });
  }
}
