import { ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import {
  errorProveedorInexistente,
  errorRubroInexistente,
  validarActualizacionProveedor,
} from '../../dominio/proveedores/Proveedor';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

export interface ResultadoActualizacionProveedor {
  codigo: 'MSG-82';
  mensaje: string;
  proveedorId: number;
  version: number;
}

/** ILA-0025 Actualizar Proveedor: nombre y RUC no cambian; bloqueo optimista por versión. */
export class ActualizarProveedor {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(
    proveedorId: number,
    entrada: Record<string, unknown>,
    usuarioSesion: UsuarioAutenticado | undefined,
  ): Promise<ResultadoActualizacionProveedor> {
    const usuario = autorizar(usuarioSesion, Modulos.PROVEEDORES);
    const versionVista = Number(entrada.version);
    if (!Number.isInteger(versionVista)) {
      throw new ErrorDominio('VAL-VERSION', 'Falta la versión del proveedor. Recargue el listado.');
    }
    const datos = validarActualizacionProveedor(entrada);

    return this.uow.ejecutar(async (r) => {
      const actual = await r.proveedores.bloquear(proveedorId);
      if (!actual) throw errorProveedorInexistente();
      if (actual.version !== versionVista) {
        throw new ErrorConflicto('PROVEEDOR-MODIFICADO', 'Otro usuario modificó este proveedor. Recargue el listado.');
      }
      if (!(await r.proveedores.existeRubro(datos.rubroId))) throw errorRubroInexistente();

      const version = await r.proveedores.actualizar(proveedorId, datos);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ACTUALIZAR_PROVEEDOR',
        entidad: 'Tab_proveedor',
        entidadId: proveedorId,
        detalle: {
          casoDeUso: 'ILA-0025',
          precioCostoAnterior: actual.precioCosto,
          precioCostoNuevo: datos.precioCosto,
          precioVentaAnterior: actual.precioVenta,
          precioVentaNuevo: datos.precioVenta,
        },
      });
      return {
        codigo: 'MSG-82',
        mensaje: 'Los datos del proveedor han sido actualizados exitosamente.',
        proveedorId,
        version,
      };
    });
  }
}
