import {
  errorEmpleadoInexistente,
  errorSinSueldoVigente,
  exigirGerente,
  validarRegistroPago,
} from '../../dominio/personal/Sueldo';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

export interface ResultadoRegistroPago {
  codigo: 'MSG-132';
  mensaje: string;
  pagoId: number;
}

// ILA-0048 / CU-PER-09 — Registrar pago de sueldo (EDU-0011).
export class RegistrarPagoSueldo {
  constructor(private readonly uow: UnidadDeTrabajo) {}

  async ejecutar(entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined): Promise<ResultadoRegistroPago> {
    const usuario = autorizar(usuarioSesion, Modulos.PERSONAL);
    exigirGerente(usuario, 'Acceso denegado. Solo el perfil Gerente puede registrar pagos de sueldo.');
    const datos = validarRegistroPago(entrada);

    return this.uow.ejecutar(async (r) => {
      // RN-PER-12: LBL-32 es informativo; el monto puede diferir del sueldo base (adelantos o pagos parciales).
      if (!(await r.personal.bloquear(datos.empleadoId))) throw errorEmpleadoInexistente();
      const sueldoId = await r.sueldos.vigente(datos.empleadoId);
      if (sueldoId === null) throw errorSinSueldoVigente();
      const pagoId = await r.pagosSueldo.registrar(datos, sueldoId, usuario.id);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'REGISTRAR_PAGO_SUELDO',
        entidad: 'Tab_pago_sueldo',
        entidadId: pagoId,
        detalle: { ilacion: 'ILA-0048', empleadoId: datos.empleadoId, monto: datos.monto, fechaPago: datos.fechaPago },
      });
      return { codigo: 'MSG-132', mensaje: 'El pago del sueldo ha sido registrado exitosamente.', pagoId };
    });
  }
}
