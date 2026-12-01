import { errorPerfilDuplicado, validarModulosPerfil, validarRegistroPerfil } from '../../dominio/seguridad/Perfil';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from './autorizar';

export interface ResultadoRegistroPerfil {
  codigo: 'MSG-97';
  mensaje: string;
  perfilId: number;
  codigoPerfil: string;
}

// ILA-0031 / CU-SEG-07 — Registrar perfil de permisos (EDU-0008, INT-031).
export class RegistrarPerfil {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoRegistroPerfil> {
    const usuario = autorizar(usuarioSesion, Modulos.SEGURIDAD);
    const datos = validarRegistroPerfil(entrada);

    return this.uow.ejecutar(async (r) => {
      const modulos = validarModulosPerfil(datos.rol, datos.modulos, await r.perfiles.catalogoModulos());
      if (await r.perfiles.existeNombre(datos.nombre)) throw errorPerfilDuplicado();

      const { id, codigo } = await r.perfiles.registrar({ ...datos, modulos });
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'REGISTRAR_PERFIL',
        entidad: 'Tab_perfil_permiso',
        entidadId: id,
        detalle: { ilacion: 'ILA-0031', codigo, nombre: datos.nombre, rol: datos.rol, modulos },
      });
      return {
        codigo: 'MSG-97',
        mensaje: 'El perfil de permisos ha sido registrado exitosamente en el sistema.',
        perfilId: id,
        codigoPerfil: codigo,
      };
    });
  }
}
