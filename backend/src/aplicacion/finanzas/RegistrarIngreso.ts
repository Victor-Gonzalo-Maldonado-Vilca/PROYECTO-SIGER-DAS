import { hoyEnLima } from '../../dominio/finanzas/fechas';
import {
  AREA_TALLER,
  errorAreaNoHabilitada,
  errorAreaNoSeleccionada,
  errorMecanicoNoSeleccionado,
  errorSinMecanicos,
  validarIngreso,
} from '../../dominio/finanzas/Ingreso';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type { UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { autorizar } from '../seguridad/autorizar';

/** ILA-0056 Registrar ingreso por área de negocio (registro manual). */
export class RegistrarIngreso {
  constructor(
    private readonly uow: UnidadDeTrabajo,
    private readonly hoy: () => string = hoyEnLima,
  ) {}

  async ejecutar(entrada: Record<string, unknown>, usuarioSesion: UsuarioAutenticado | undefined) {
    const usuario = autorizar(usuarioSesion, Modulos.FINANCIERO);
    const datos = { ...validarIngreso(entrada, this.hoy()), usuarioId: usuario.id };

    return this.uow.ejecutar(async (r) => {
      const area = await r.ingresos.area(datos.areaId);
      if (!area) throw errorAreaNoSeleccionada();
      if (!area.habilitada) throw errorAreaNoHabilitada(area.nombre);
      // En otra área el mecánico se ignora.
      const empleadoId = area.nombre === AREA_TALLER ? datos.empleadoId : null;
      if (area.nombre === AREA_TALLER && (empleadoId === null || !(await r.ingresos.esMecanico(empleadoId)))) {
        throw (await r.ingresos.hayMecanicos()) ? errorMecanicoNoSeleccionado() : errorSinMecanicos();
      }
      const ingreso = { ...datos, empleadoId };
      const { id, codigo } = await r.ingresos.registrar(ingreso);
      await r.auditoria.registrar({
        usuarioId: usuario.id,
        accion: 'REGISTRAR_INGRESO',
        entidad: 'Tab_ING',
        entidadId: id,
        detalle: { casoDeUso: 'ILA-0056', codigo, ...ingreso },
      });
      return {
        codigo: 'MSG-133',
        mensaje: 'El ingreso ha sido registrado exitosamente en el sistema.',
        ingresoId: id,
        codigoIngreso: codigo,
      };
    });
  }
}
