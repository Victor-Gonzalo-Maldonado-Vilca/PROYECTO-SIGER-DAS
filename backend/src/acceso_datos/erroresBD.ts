import { QueryFailedError } from 'typeorm';
import { ErrorConflicto } from '../dominio/compartido/errores';
import { errorNombreRegistrado } from '../dominio/finanzas/TipoTransaccionNegocio';
import { errorRucDuplicado } from '../dominio/proveedores/Proveedor';
import { errorPerfilConCuentasActivasAlConfirmar, errorPerfilDuplicado } from '../dominio/seguridad/Perfil';

/** Restricción única de PostgreSQL -> mensaje del catálogo. */
const RESTRICCIONES_UNICAS: Record<string, ErrorConflicto> = {
  // ILA-0023: dos registros simultáneos del mismo RUC.
  uq_proveedor_ruc: errorRucDuplicado(),
  // ILA-0008: dos registros simultáneos del mismo nombre.
  uq_tipo_transaccion_nombre: errorNombreRegistrado(),
  uq_moto_numero_motor: new ErrorConflicto('MSG-46', 'N.° de motor duplicado', 'numeroMotor'),
  uq_moto_numero_chasis: new ErrorConflicto('MSG-47', 'N.° de chasis duplicado', 'numeroChasis'),
  // ILA-0001 / RN-TAL-02: dos recepciones simultáneas de la misma moto o placa.
  uq_os_orden_activa_por_moto: new ErrorConflicto('MSG-30', 'Orden activa existente para la moto.', 'placa'),
  uq_moto_placa: new ErrorConflicto('MSG-30', 'Orden activa existente para la moto.', 'placa'),
  uq_comprobante_por_transaccion: new ErrorConflicto(
    'COMPROBANTE-EXISTE',
    'No se puede emitir la boleta: la transacción ya tiene un comprobante.',
    'transaccion',
  ),
  // CU-CLI-01 / CU-CLI-03 (RN-CLI-01): dos registros simultáneos del mismo documento.
  uq_cliente_numero_documento: new ErrorConflicto(
    'MSG-102',
    'El número de documento ingresado ya se encuentra registrado',
    'numeroDocumento',
  ),
  // MOD-03: RN-INV-02 (categorías sin homónimos) y RN-INV-06 (código de barras único).
  uq_categoria_nombre: new ErrorConflicto(
    'MSG-106',
    'Ya existe una categoría con ese nombre. Ingrese un nombre único.',
    'nombre',
  ),
  uq_producto_codigo_barras: new ErrorConflicto(
    'CODIGO-DUPLICADO',
    'El código de barras/QR ya pertenece a otro producto (RN-INV-06).',
    'codigoBarras',
  ),
  // ILA-0007 / RN-TAL-17: un comprobante se vincula a una sola orden.
  uq_os_comprobante: new ErrorConflicto(
    'COMPROBANTE-YA-VINCULADO',
    'El comprobante ya está vinculado a otra orden de servicio.',
    'comprobanteId',
  ),
  // ILA-0083: una sola proforma Pendiente o Aprobada por orden (registros simultáneos).
  uq_p_activa_por_orden: new ErrorConflicto(
    'PROFORMA-ACTIVA',
    'La orden de servicio ya tiene una proforma pendiente o aprobada.',
    'ordenId',
  ),
  // ILA-0027 (RN-PER-01): dos registros simultáneos del mismo DNI.
  uq_empleado_dni: new ErrorConflicto(
    'MSG-88',
    'Ya existe un empleado registrado con el DNI ingresado. Por favor, verifique el dato para evitar la duplicidad en el registro de personal.',
    'dni',
  ),
  // ILA-0044 (RN-PER-08): un único sueldo vigente por empleado.
  uq_sueldo_vigente_por_empleado: new ErrorConflicto(
    'MSG-124',
    'El empleado seleccionado ya cuenta con un sueldo base vigente. Utilice la opción Actualizar para modificarlo.',
    'empleadoId',
  ),
  // ILA-0067: dos registros simultáneos del mismo nombre de usuario.
  tab_usuario_usuario_key: new ErrorConflicto(
    'MSG-154',
    'El nombre de usuario ingresado ya se encuentra registrado. Por favor, elija un nombre de usuario distinto.',
    'usuario',
  ),
  // ILA-0067 / RN-SEG-05: un empleado admite una sola cuenta.
  uq_empleado_usuario: new ErrorConflicto(
    'EMPLEADO-CON-CUENTA',
    'El empleado seleccionado ya cuenta con una cuenta de usuario. Cada empleado admite una sola cuenta de acceso.',
    'empleadoId',
  ),
  // ILA-0031: dos registros simultáneos del mismo nombre de perfil (script 024 y la restricción original).
  uq_perfil_nombre: errorPerfilDuplicado(),
  tab_perfil_permiso_nombre_perfil_key: errorPerfilDuplicado(),
  // ILA-0071: dos registros simultáneos de datos fiscales vigentes.
  uq_emisor_activo: new ErrorConflicto('MSG-01', 'Error en el registro de datos fiscales: Ya existen datos fiscales registrados', 'ruc'),
  uq_emisor_ruc_activo: new ErrorConflicto('MSG-01', 'Error en el registro de datos fiscales: Ya existen datos fiscales registrados', 'ruc'),
  uq_cs_orden: new ErrorConflicto(
    'MSG-05',
    'Error en el registro de conformidad: la orden ya tiene una conformidad registrada',
    'ordenId',
  ),
};

/**
 * Si dos usuarios registran el mismo motor al mismo tiempo, ambos pasan el SELECT
 * del paso 6, pero el índice único rechaza el segundo INSERT (código 23505).
 * Aquí se traduce ese error técnico al mensaje de negocio correspondiente.
 */
export function traducirErrorBD(error: unknown): unknown {
  if (error instanceof QueryFailedError) {
    const driver = error.driverError as { code?: string; constraint?: string };
    // RN-INV-04: se registró un producto en la categoría mientras se eliminaba.
    if (driver.code === '23503' && driver.constraint === 'fk_producto_categoria') {
      return new ErrorConflicto('CATEGORIA-CON-PRODUCTOS', 'No se puede eliminar la categoría porque tiene productos asociados');
    }
    // ILA-0034: se asignó el perfil a una cuenta mientras se eliminaba.
    if (driver.code === '23503' && driver.constraint === 'tab_usuario_perfil_id_fkey') {
      return errorPerfilConCuentasActivasAlConfirmar();
    }
    if (driver.code === '23505' && driver.constraint && RESTRICCIONES_UNICAS[driver.constraint]) {
      const base = RESTRICCIONES_UNICAS[driver.constraint];
      return new ErrorConflicto(base.codigo, base.message, base.campo);
    }
  }
  return error;
}
