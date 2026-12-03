import { errorSinDatosFiscales } from '../../dominio/fiscal/DatosFiscales';
import type { UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizarGestionFiscal } from './RegistrarDatosFiscales';

/**
 * ILA-0074 — Eliminación de datos fiscales (INT-074, LBL-04 confirma en la pantalla).
 * Baja lógica de tab_e y tab_rl (D5): los comprobantes emitidos conservan su emisor.
 * Sin emisor activo no se emite ningún comprobante nuevo.
 */
export class EliminarDatosFiscales {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(usuarioSesion: UsuarioAutenticado | undefined): Promise<{ mensaje: string }> {
    const usuario = autorizarGestionFiscal(usuarioSesion);
    return this.uow.ejecutar(async (r) => {
      const actual = await r.datosFiscales.bloquearVigente();
      if (!actual) throw errorSinDatosFiscales();
      await r.datosFiscales.darDeBaja(actual.emisorId, actual.representanteId);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ELIMINAR_DATOS_FISCALES',
        entidad: 'Tab_E',
        entidadId: actual.emisorId,
        detalle: { ilacion: 'ILA-0074', ruc: actual.ruc },
      });
      return { mensaje: 'Datos fiscales eliminados correctamente' };
    });
  }
}
