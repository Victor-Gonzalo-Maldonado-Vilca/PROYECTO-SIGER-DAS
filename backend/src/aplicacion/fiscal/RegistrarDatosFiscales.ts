import { ErrorAutorizacion } from '../../dominio/compartido/errores';
import { errorFiscalConflicto, validarDatosFiscales } from '../../dominio/fiscal/DatosFiscales';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

/** EDU-0018: solo el Gerente administra los datos fiscales (módulo MOD-08 + rol). */
export function autorizarGestionFiscal(usuarioSesion: UsuarioAutenticado | undefined): UsuarioAutenticado {
  const usuario = autorizar(usuarioSesion, Modulos.COMPROBANTES);
  if (usuario.rol !== Rol.GERENTE) {
    throw new ErrorAutorizacion('Solo el gerente puede gestionar los datos fiscales.');
  }
  return usuario;
}

export interface ResultadoRegistroFiscal {
  mensaje: string;
  emisorId: number;
}

/**
 * ILA-0071 — Registro de datos fiscales y representación legal (EDU-0018, INT-071).
 * tab_e y tab_rl se insertan en una sola transacción; MSG-01 con el motivo si falla.
 */
export class RegistrarDatosFiscales {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoRegistroFiscal> {
    const usuario = autorizarGestionFiscal(usuarioSesion);
    const datos = validarDatosFiscales(entrada, 'registro');

    return this.uow.ejecutar(async (r) => {
      if ((await r.datosFiscales.bloquearVigente()) || (await r.datosFiscales.existeRucActivo(datos.ruc))) {
        throw errorFiscalConflicto('registro', 'Ya existen datos fiscales registrados', 'ruc');
      }
      const { emisorId } = await r.datosFiscales.registrar(datos);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'REGISTRAR_DATOS_FISCALES',
        entidad: 'Tab_E',
        entidadId: emisorId,
        detalle: { ilacion: 'ILA-0071', ruc: datos.ruc },
      });
      return { mensaje: 'Datos fiscales registrados correctamente', emisorId };
    });
  }
}
