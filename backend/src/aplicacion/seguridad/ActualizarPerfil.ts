import {
  errorPerfilDuplicado,
  errorPerfilInexistente,
  errorPerfilModificado,
  errorSinAccesoSeguridad,
  validarActualizacionPerfil,
  validarModulosPerfil,
} from '../../dominio/seguridad/Perfil';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from './autorizar';

export interface ResultadoActualizacionPerfil {
  codigo: 'MSG-100';
  mensaje: string;
  version: number;
}

// ILA-0033 / CU-SEG-09 — Actualizar perfil de permisos (EDU-0008, INT-033). El rol no cambia (RN-SEG-14).
export class ActualizarPerfil {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(
    perfilId: number,
    entrada: Record<string, unknown>,
    usuarioSesion: UsuarioAutenticado | undefined,
  ): Promise<ResultadoActualizacionPerfil> {
    const usuario = autorizar(usuarioSesion, Modulos.SEGURIDAD);
    const datos = validarActualizacionPerfil(entrada);

    return this.uow.ejecutar(async (r) => {
      // Orden fijo de bloqueos: primero los perfiles con MOD-01, luego el perfil editado.
      const conSeguridad = await r.perfiles.bloquearPerfilesConSeguridad();
      const perfil = await r.perfiles.bloquearPerfil(perfilId);
      if (!perfil) throw errorPerfilInexistente();
      if (perfil.version !== datos.version) throw errorPerfilModificado();

      // Paso 9 / RN-SEG-12: la restricción se reaplica sobre el rol guardado, no sobre uno enviado.
      const modulos = validarModulosPerfil(perfil.rol, datos.modulos, await r.perfiles.catalogoModulos());
      if (datos.nombre.toLowerCase() !== perfil.nombre.toLowerCase() && (await r.perfiles.existeNombre(datos.nombre, perfil.id))) {
        throw errorPerfilDuplicado();
      }

      // Decisión del integrante 2: quitar MOD-01 no puede dejar sin administrador de usuarios y perfiles.
      const pierdeSeguridad = perfil.modulos.includes(Modulos.SEGURIDAD) && !modulos.includes(Modulos.SEGURIDAD);
      if (pierdeSeguridad && (await r.perfiles.contarCuentasActivas(conSeguridad.filter((id) => id !== perfil.id))) === 0) {
        throw errorSinAccesoSeguridad();
      }

      const version = await r.perfiles.actualizar(perfil.id, datos.nombre, datos.descripcion, modulos);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ACTUALIZAR_PERFIL',
        entidad: 'Tab_perfil_permiso',
        entidadId: perfil.id,
        detalle: {
          ilacion: 'ILA-0033',
          codigo: perfil.codigo,
          nombreAnterior: perfil.nombre,
          nombreNuevo: datos.nombre,
          modulosAnteriores: perfil.modulos,
          modulosNuevos: modulos,
        },
      });
      return {
        codigo: 'MSG-100',
        mensaje:
          'El perfil de permisos ha sido actualizado exitosamente. Los cambios serán aplicados a todos los usuarios asociados a este rol.',
        version,
      };
    });
  }
}
