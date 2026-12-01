import { ErrorDominio } from '../../dominio/compartido/errores';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

/** ILA-0057 Eliminar ingreso: el borrado y su auditoría van en la misma transacción. */
export class EliminarIngreso {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(ingresoId: number, entrada: { motivo?: unknown }, usuarioSesion: UsuarioAutenticado | undefined) {
    const usuario = autorizar(usuarioSesion, Modulos.FINANCIERO);
    const motivo = typeof entrada.motivo === 'string' ? entrada.motivo.trim() : '';
    if (!motivo) throw new ErrorDominio('LBL-27', 'Debe ingresar el motivo de la eliminación.', 'motivo');
    if (motivo.length > 300) {
      throw new ErrorDominio('LBL-27', 'El motivo admite como máximo 300 caracteres.', 'motivo');
    }

    return this.uow.ejecutar(async (r) => {
      const ingreso = await r.ingresos.bloquear(ingresoId);
      if (!ingreso) throw new ErrorDominio('LBL-27', 'El ingreso seleccionado ya no existe en el sistema.');
      await r.ingresos.eliminar(ingresoId);
      const { codigo, areaId, monto, concepto, fecha, empleadoId } = ingreso;
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'ELIMINAR_INGRESO',
        entidad: 'Tab_ING',
        entidadId: ingresoId,
        motivo,
        detalle: { casoDeUso: 'ILA-0057', codigo, areaId, monto, concepto, fecha, empleadoId },
      });
      return {
        codigo: 'MSG-134',
        mensaje: 'El ingreso ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse.',
        ingresoId,
      };
    });
  }
}
