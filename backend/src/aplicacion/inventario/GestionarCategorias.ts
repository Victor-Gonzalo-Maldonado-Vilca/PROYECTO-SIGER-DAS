import { ErrorAutorizacion, ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import { admiteProductos, validarCategoria } from '../../dominio/inventario/Inventario';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

export interface ResultadoCategoria {
  codigo: string;
  mensaje: string;
  categoriaId: number;
  version?: number;
}

const errorNombreDuplicado = () =>
  new ErrorConflicto('MSG-106', 'Ya existe una categoría con ese nombre. Ingrese un nombre único.', 'nombre');

/**
 * EDU-0009 — Gestión de Categorías de Productos y Servicios (MOD-03).
 * Clase de control: GestorInventario. Actor: Administrador / Encargado de Almacén
 * (ACT-0001), que en SIGER es el perfil Gerente.
 */
export class GestionarCategorias {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  private administrador(usuarioSesion: UsuarioAutenticado | undefined): UsuarioAutenticado {
    const usuario = autorizar(usuarioSesion, Modulos.INVENTARIO);
    if (usuario.rol !== Rol.GERENTE) {
      throw new ErrorAutorizacion('Solo el administrador (gerente) puede gestionar las categorías.');
    }
    return usuario;
  }

  /**
   * CU-INV-01 — Registrar categoría.
   * Paso 9: nombre (MSG-103), tipo (MSG-104), subcategoría (MSG-105) y unicidad (MSG-106).
   * Paso 10: INSERT en Tab_categoria.
   */
  async registrar(entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoCategoria> {
    const usuario = this.administrador(usuarioSesion);
    const datos = validarCategoria(entrada);
    return this.uow.ejecutar(async (r) => {
      if (await r.inventario.existeNombreCategoria(datos.nombre)) throw errorNombreDuplicado();
      const categoriaId = await r.inventario.registrarCategoria(datos);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'REGISTRAR_CATEGORIA',
        entidad: 'Tab_categoria',
        entidadId: categoriaId,
        detalle: { casoDeUso: 'CU-INV-01', nombre: datos.nombre, tipo: datos.tipo },
      });
      return { codigo: 'CATEGORIA-REGISTRADA', mensaje: 'Categoría registrada correctamente', categoriaId };
    });
  }

  /**
   * CU-INV-02 — Actualizar categoría (RN-INV-03).
   * Adición del equipo: si la categoría ya clasifica productos de almacén, no puede
   * cambiar a Motos o Servicios de Taller, porque esos productos quedarían sin tipo.
   */
  async actualizar(
    categoriaId: number,
    entrada: Record<string, unknown>,
    usuarioSesion: UsuarioAutenticado | undefined,
  ): Promise<ResultadoCategoria> {
    const usuario = this.administrador(usuarioSesion);
    const versionVista = Number(entrada.version);
    if (!Number.isInteger(versionVista)) {
      throw new ErrorDominio('VAL-VERSION', 'Falta la versión de la categoría. Recargue el listado.');
    }
    const datos = validarCategoria(entrada);

    return this.uow.ejecutar(async (r) => {
      const actual = await r.inventario.bloquearCategoria(categoriaId);
      if (!actual) throw new ErrorDominio('NO-ENCONTRADO', 'La categoría no existe.');
      if (actual.version !== versionVista) {
        throw new ErrorConflicto('CATEGORIA-MODIFICADA', 'Otro usuario modificó esta categoría. Recargue el listado.');
      }
      if (await r.inventario.existeNombreCategoria(datos.nombre, categoriaId)) throw errorNombreDuplicado();
      if (!admiteProductos(datos.tipo) && (await r.inventario.contarProductosDeCategoria(categoriaId)) > 0) {
        throw new ErrorConflicto(
          'CATEGORIA-CON-PRODUCTOS',
          'No se puede cambiar a Motos o Servicios de Taller: la categoría tiene repuestos o accesorios en el inventario.',
          'tipo',
        );
      }

      const version = await r.inventario.actualizarCategoria(categoriaId, datos);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ACTUALIZAR_CATEGORIA',
        entidad: 'Tab_categoria',
        entidadId: categoriaId,
        detalle: { casoDeUso: 'CU-INV-02', antes: { nombre: actual.nombre, tipo: actual.tipo }, despues: datos },
      });
      return { codigo: 'CATEGORIA-ACTUALIZADA', mensaje: 'Categoría actualizada correctamente', categoriaId, version };
    });
  }

  /**
   * CU-INV-03 — Eliminar categoría (borrado físico).
   * RN-INV-04: no se elimina si tiene productos asociados. La categoría se bloquea
   * y la FK de Tab_producto impide, además, que se cuele un producto a la vez.
   */
  async eliminar(categoriaId: number, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoCategoria> {
    const usuario = this.administrador(usuarioSesion);
    return this.uow.ejecutar(async (r) => {
      const categoria = await r.inventario.bloquearCategoria(categoriaId);
      if (!categoria) throw new ErrorDominio('NO-ENCONTRADO', 'La categoría no existe.');
      if ((await r.inventario.contarProductosDeCategoria(categoriaId)) > 0) {
        throw new ErrorConflicto(
          'CATEGORIA-CON-PRODUCTOS',
          'No se puede eliminar la categoría porque tiene productos asociados',
        );
      }
      await r.inventario.eliminarCategoria(categoriaId);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ELIMINAR_CATEGORIA',
        entidad: 'Tab_categoria',
        entidadId: categoriaId,
        detalle: { casoDeUso: 'CU-INV-03', nombre: categoria.nombre, tipo: categoria.tipo },
      });
      return { codigo: 'CATEGORIA-ELIMINADA', mensaje: 'Categoría eliminada correctamente', categoriaId };
    });
  }
}
