import { errorFiscalConflicto, errorSinDatosFiscales, validarDatosFiscales } from '../../dominio/fiscal/DatosFiscales';
import type { UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizarGestionFiscal } from './RegistrarDatosFiscales';

export interface ResultadoActualizacionFiscal {
  mensaje: string;
  version: number;
}

/**
 * ILA-0073 — Actualización de datos fiscales (INT-073). Empresa y representante se
 * actualizan en una sola transacción; la versión evita pisar la edición de otro usuario.
 */
export class ActualizarDatosFiscales {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoActualizacionFiscal> {
    const usuario = autorizarGestionFiscal(usuarioSesion);
    const datos = validarDatosFiscales(entrada, 'actualizacion');
    const versionVista = Number(entrada.version);

    return this.uow.ejecutar(async (r) => {
      const actual = await r.datosFiscales.bloquearVigente();
      if (!actual) throw errorSinDatosFiscales();
      if (!Number.isInteger(versionVista) || actual.version !== versionVista) {
        throw errorFiscalConflicto('actualizacion', 'Otro usuario modificó los datos fiscales. Recargue la pantalla');
      }
      // A diferencia del registro, no se valida unicidad del RUC (ESP-0073): solo hay un emisor vigente.
      const version = await r.datosFiscales.actualizar(actual.emisorId, actual.representanteId, datos);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ACTUALIZAR_DATOS_FISCALES',
        entidad: 'Tab_E',
        entidadId: actual.emisorId,
        detalle: { ilacion: 'ILA-0073', rucAnterior: actual.ruc, rucNuevo: datos.ruc },
      });
      return { mensaje: 'Datos fiscales actualizados correctamente', version };
    });
  }
}
