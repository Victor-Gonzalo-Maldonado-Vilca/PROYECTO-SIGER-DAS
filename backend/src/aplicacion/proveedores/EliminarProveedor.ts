import { ErrorConflicto } from '../../dominio/compartido/errores';
import { errorProveedorInexistente } from '../../dominio/proveedores/Proveedor';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

export interface ResultadoEliminacionProveedor {
  codigo: 'MSG-84';
  mensaje: string;
  proveedorId: number;
}

/** ILA-0026 Eliminar Proveedor: borrado físico solo sin operaciones activas. */
export class EliminarProveedor {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  /** Pasos 5 y 6: datos de MOD-07 (modal) si no hay dependencias. */
  async verificar(proveedorId: number, usuarioSesion: UsuarioAutenticado | undefined) {
    autorizar(usuarioSesion, Modulos.PROVEEDORES);
    return this.uow.ejecutar(async (r) => {
      const { id, nombre, ruc } = await this.eliminable(r, proveedorId);
      return { id, nombre, ruc };
    });
  }

  /** Paso 8: se vuelve a verificar con la fila bloqueada. */
  async ejecutar(
    proveedorId: number,
    usuarioSesion: UsuarioAutenticado | undefined,
  ): Promise<ResultadoEliminacionProveedor> {
    const usuario = autorizar(usuarioSesion, Modulos.PROVEEDORES);
    return this.uow.ejecutar(async (r) => {
      const proveedor = await this.eliminable(r, proveedorId);
      await r.proveedores.eliminar(proveedorId);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ELIMINAR_PROVEEDOR',
        entidad: 'Tab_proveedor',
        entidadId: proveedorId,
        detalle: { casoDeUso: 'ILA-0026', codigo: proveedor.codigo, nombre: proveedor.nombre, ruc: proveedor.ruc },
      });
      return {
        codigo: 'MSG-84',
        mensaje: 'El proveedor ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse.',
        proveedorId,
      };
    });
  }

  private async eliminable(r: RepositoriosTransaccionales, proveedorId: number) {
    const proveedor = await r.proveedores.bloquear(proveedorId);
    if (!proveedor) throw errorProveedorInexistente();
    if (await r.proveedores.tieneOperacionesActivas(proveedorId)) {
      throw new ErrorConflicto(
        'MSG-83',
        'No es posible eliminar el proveedor seleccionado porque registra operaciones activas asociadas en el sistema. Por favor, finalice o cancele dichas operaciones antes de proceder con la baja del proveedor.',
      );
    }
    return proveedor;
  }
}
