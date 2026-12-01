import { ErrorConflicto, ErrorDominio } from '../compartido/errores';
import { Rol } from '../seguridad/permisos';
import { normalizarTelefono } from '../ordenes/RecepcionOrden';

// MOD-07 Personal (EDU-0007, Vista Lógica Fig08): Empleado y su sueldo base vigente.

export interface DatosEmpleado {
  nombreCompleto: string;
  dni: string;
  direccion: string;
  telefono: string;
  cargo: string;
  rol: Rol;
}

// INP-54: el sueldo inicial se guarda como primer sueldo vigente en Tab_sueldo_empleado (decisión del equipo).
export interface DatosRegistroEmpleado extends DatosEmpleado {
  sueldo: number;
}

export interface FilaEmpleado {
  id: number;
  codigo: string;
  nombreCompleto: string;
  dni: string;
  cargo: string;
  rol: Rol;
}

// MOD-08 de ILA-0028: detalle en solo lectura con el sueldo vigente.
export interface DetalleEmpleado extends FilaEmpleado {
  direccion: string;
  telefono: string;
  sueldo: number | null;
  // ILA-0029: versión que MOD-09 devuelve al guardar (bloqueo optimista).
  version: number;
}

const ROLES: readonly string[] = Object.values(Rol);

const texto = (v: unknown) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : v == null ? '' : String(v).trim());

// MSG-85 con el nombre del campo de la interfaz.
const obligatorio = (etiqueta: string, campo: string) =>
  new ErrorDominio('MSG-85', `El campo ${etiqueta} es obligatorio. Por favor, complételo para continuar.`, campo);

const errorLongitud = (etiqueta: string, maximo: number, campo: string) =>
  new ErrorDominio('VAL-EMPLEADO', `El campo ${etiqueta} admite como máximo ${maximo} caracteres.`, campo);

// MSG-87: número positivo con a lo sumo dos decimales (moneda del sistema).
export function validarSueldo(valor: unknown): number {
  const crudo = typeof valor === 'string' ? valor.trim() : valor;
  const monto = typeof crudo === 'number' ? crudo : crudo === '' || crudo == null ? NaN : Number(crudo);
  if (!Number.isFinite(monto) || monto <= 0 || monto >= 1e8 || !/^\d+(\.\d{1,2})?$/.test(String(monto))) {
    throw new ErrorDominio(
      'MSG-87',
      'El sueldo ingresado debe ser un valor numérico positivo mayor que cero. Por favor, corrija el dato para continuar.',
      'sueldo',
    );
  }
  return monto;
}

// ILA-0027 pasos 6 a 8 (RN-PER-01, RN-PER-02): obligatorios en el orden del formulario, DNI y sueldo.
export function validarRegistroEmpleado(entrada: Record<string, unknown>): DatosRegistroEmpleado {
  const nombreCompleto = texto(entrada.nombreCompleto);
  const dni = texto(entrada.dni).replace(/\s/g, '');
  const direccion = texto(entrada.direccion);
  const telefono = texto(entrada.telefono);
  const cargo = texto(entrada.cargo);
  const sueldo = entrada.sueldo;
  const rol = texto(entrada.rol).toUpperCase();

  if (!nombreCompleto) throw obligatorio('Nombre Completo', 'nombreCompleto');
  if (!dni) throw obligatorio('DNI', 'dni');
  if (!direccion) throw obligatorio('Dirección', 'direccion');
  if (!telefono) throw obligatorio('Teléfono', 'telefono');
  if (!cargo) throw obligatorio('Cargo', 'cargo');
  if (sueldo == null || texto(sueldo) === '') throw obligatorio('Sueldo', 'sueldo');
  if (!rol) throw obligatorio('Rol', 'rol');

  // RN-PER-01: 8 dígitos numéricos (FD-DCU-07, flujo 6.a).
  if (!/^\d{8}$/.test(dni)) {
    throw new ErrorDominio(
      'MSG-86',
      'El DNI ingresado no tiene un formato válido. Por favor, verifique el dato e intente nuevamente.',
      'dni',
    );
  }
  const monto = validarSueldo(sueldo);
  // RN-PER-02: solo los roles del catálogo de EDU-0008.
  if (!ROLES.includes(rol)) {
    throw new ErrorDominio('VAL-EMPLEADO', 'Seleccione un rol válido: Gerente, Vendedor o Mecánico.', 'rol');
  }

  if (nombreCompleto.length > 120) throw errorLongitud('Nombre Completo', 120, 'nombreCompleto');
  const telefonoNormalizado = validarFormatoContacto(direccion, telefono, cargo);

  return { nombreCompleto, dni, direccion, telefono: telefonoNormalizado, cargo, rol: rol as Rol, sueldo: monto };
}

// Formato de los datos editables (ILA-0027 e ILA-0029); devuelve el teléfono normalizado.
function validarFormatoContacto(direccion: string, telefono: string, cargo: string): string {
  const telefonoNormalizado = normalizarTelefono(telefono);
  if (!telefonoNormalizado) {
    throw new ErrorDominio(
      'VAL-EMPLEADO',
      'Teléfono inválido: celular de 9 dígitos (9XXXXXXXX) o fijo de 6 a 9 dígitos.',
      'telefono',
    );
  }
  if (direccion.length > 200) throw errorLongitud('Dirección', 200, 'direccion');
  if (cargo.length > 60) throw errorLongitud('Cargo', 60, 'cargo');
  return telefonoNormalizado;
}

// ILA-0029: solo dirección, teléfono, cargo y sueldo; nombre, DNI y rol son inmutables (RN-PER-04).
export interface DatosActualizacionEmpleado {
  direccion: string;
  telefono: string;
  cargo: string;
  sueldo: number;
}

// ILA-0029 pasos 10 y 11: obligatorios (MSG-85) y sueldo (MSG-87); lo demás de la entrada se ignora.
export function validarActualizacionEmpleado(entrada: Record<string, unknown>): DatosActualizacionEmpleado {
  const direccion = texto(entrada.direccion);
  const telefono = texto(entrada.telefono);
  const cargo = texto(entrada.cargo);
  const sueldo = entrada.sueldo;

  if (!direccion) throw obligatorio('Dirección', 'direccion');
  if (!telefono) throw obligatorio('Teléfono', 'telefono');
  if (!cargo) throw obligatorio('Cargo', 'cargo');
  if (sueldo == null || texto(sueldo) === '') throw obligatorio('Sueldo', 'sueldo');
  const monto = validarSueldo(sueldo);
  const telefonoNormalizado = validarFormatoContacto(direccion, telefono, cargo);

  return { direccion, telefono: telefonoNormalizado, cargo, sueldo: monto };
}

// ESP-0030 paso 4 (RN-PER-05): mensaje literal de la especificación, que no le asigna código MSG.
export const errorEmpleadoConReferencias = () =>
  new ErrorConflicto(
    'EMPLEADO-CON-REFERENCIAS',
    'No es posible eliminar al empleado: existen registros asociados (órdenes de servicio u otras referencias) que impiden la baja.',
  );

// Bloqueo optimista: otro usuario guardó cambios después de que se abrió MOD-09.
export const errorEmpleadoModificado = () =>
  new ErrorConflicto(
    'EMPLEADO-MODIFICADO',
    'Otro usuario modificó este empleado mientras lo editaba. Cierre la ventana y vuelva a abrirla para ver los datos actuales.',
  );

// ILA-0028 / ESP-0028 paso 2: INP-55 vacío al presionar BTN-13.
export function validarCriterioBusqueda(valor: string): string {
  const criterio = valor.trim().replace(/\s+/g, ' ');
  if (!criterio) throw new ErrorDominio('MSG-91', 'Debe ingresar un criterio de búsqueda válido.', 'criterio');
  if (criterio.length > 120) {
    throw new ErrorDominio('VAL-EMPLEADO', 'El criterio de búsqueda admite como máximo 120 caracteres.', 'criterio');
  }
  return criterio;
}

export const errorEmpleadoNoEncontrado = () => new ErrorDominio('NO-ENCONTRADO', 'El empleado no existe.');

export const errorDniDuplicado = () =>
  new ErrorConflicto(
    'MSG-88',
    'Ya existe un empleado registrado con el DNI ingresado. Por favor, verifique el dato para evitar la duplicidad en el registro de personal.',
    'dni',
  );
