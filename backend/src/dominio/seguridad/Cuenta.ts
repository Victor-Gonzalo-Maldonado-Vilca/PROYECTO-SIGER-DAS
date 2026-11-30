import { ErrorConflicto, ErrorDominio } from '../compartido/errores';
import type { Rol } from './permisos';

// MOD-01 Cuentas de usuario (EDU-0017, Tab_USR = tab_usuario). CU-SEG-03: toda cuenta pertenece a un empleado.

export interface DatosRegistroCuenta {
  empleadoId: number;
  usuario: string;
  contrasena: string;
  perfilId: number;
}

// Fila de TBL-44 / TBL-45; también alimenta LBL-40 (ILA-0068) sin otra consulta.
export interface FilaCuenta {
  id: number;
  usuario: string;
  nombreCompleto: string;
  perfil: string;
  estado: 'ACTIVA' | 'INACTIVA';
  codigoEmpleado: string | null;
  // ISO 8601; null si nunca inició sesión.
  ultimoIngreso: string | null;
  // ILA-0069: SEL-39 parte del perfil actual y se filtra por el rol del empleado.
  perfilId: number;
  rolEmpleado: Rol | null;
  // RNF-0008: bloqueo optimista al editar.
  version: number;
  // ILA-0070 / CU-SEG-06: ISO 8601 de la baja; null si sigue activa.
  fechaDesactivacion: string | null;
}

// Selector de empleado: solo los que aún no tienen cuenta (RN-SEG-05).
export interface EmpleadoSinCuenta {
  id: number;
  codigo: string;
  nombreCompleto: string;
  rol: Rol;
}

// Opción de SEL-37 (Tab_PRF = tab_perfil_permiso).
export interface OpcionPerfil {
  id: number;
  nombre: string;
  rol: Rol;
}

export const LONGITUD_MINIMA_CONTRASENA = 8;

const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim());
const id = (v: string) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null;
};

const MSG_152 = 'Todos los campos son obligatorios. Por favor, complete la información solicitada.';

// ILA-0067 paso 8: obligatorios (MSG-152), coincidencia (MSG-153) y formato; unicidad y perfil se ven en la BD.
export function validarRegistroCuenta(entrada: Record<string, unknown>): DatosRegistroCuenta {
  const empleado = texto(entrada.empleadoId);
  const usuario = texto(entrada.usuario);
  // La contraseña no se recorta: los espacios forman parte de ella.
  const contrasena = typeof entrada.contrasena === 'string' ? entrada.contrasena : '';
  const confirmacion = typeof entrada.confirmacion === 'string' ? entrada.confirmacion : '';
  const perfil = texto(entrada.perfilId);

  const campos: Array<[string, string]> = [
    ['empleadoId', empleado],
    ['usuario', usuario],
    ['contrasena', contrasena],
    ['confirmacion', confirmacion],
    ['perfilId', perfil],
  ];
  const vacio = campos.find(([, valor]) => !valor);
  if (vacio) throw new ErrorDominio('MSG-152', MSG_152, vacio[0]);

  if (contrasena !== confirmacion) {
    throw new ErrorDominio('MSG-153', 'La contraseña y su confirmación no coinciden. Verifique e intente nuevamente.', 'confirmacion');
  }
  if (!/^[A-Za-z0-9._-]{3,40}$/.test(usuario)) {
    throw new ErrorDominio(
      'VAL-USUARIO',
      'El usuario debe tener de 3 a 40 caracteres: letras sin tilde, números, punto, guion o guion bajo.',
      'usuario',
    );
  }
  validarLongitudContrasena(contrasena);

  const empleadoId = id(empleado);
  if (!empleadoId) throw errorEmpleadoInexistente();
  const perfilId = id(perfil);
  if (!perfilId) throw errorPerfilNoValido();
  return { empleadoId, usuario, contrasena, perfilId };
}

// SEL-41: criterio opcional; vacío lista todo.
export function leerCriterioCuentas(valor: unknown): string | undefined {
  const criterio = texto(valor).replace(/\s+/g, ' ');
  if (!criterio) return undefined;
  if (criterio.length > 120) {
    throw new ErrorDominio('VAL-USUARIO', 'El criterio de búsqueda admite como máximo 120 caracteres.', 'criterio');
  }
  return criterio;
}

// MSG-154 (también lo devuelve la restricción única ante registros simultáneos).
export const errorUsuarioDuplicado = () =>
  new ErrorConflicto(
    'MSG-154',
    'El nombre de usuario ingresado ya se encuentra registrado. Por favor, elija un nombre de usuario distinto.',
    'usuario',
  );

// CU-SEG-03 6.b / RN-SEG-05: la ficha no da código.
export const errorEmpleadoConCuenta = () =>
  new ErrorConflicto(
    'EMPLEADO-CON-CUENTA',
    'El empleado seleccionado ya cuenta con una cuenta de usuario. Cada empleado admite una sola cuenta de acceso.',
    'empleadoId',
  );

export const errorEmpleadoInexistente = () =>
  new ErrorDominio('NO-ENCONTRADO', 'El empleado seleccionado no existe.', 'empleadoId');

// ILA-0067 paso 8: perfil inexistente o de un rol distinto al del empleado.
export const errorPerfilNoValido = () =>
  new ErrorDominio('PERFIL-NO-VALIDO', 'El perfil seleccionado no es válido para el rol del empleado.', 'perfilId');

// ---------------- ILA-0069 Actualizar perfil y contraseña ----------------

export interface DatosActualizacionCuenta {
  perfilId: number;
  // null: se conserva la contraseña actual (el cambio es opcional).
  contrasena: string | null;
  version: number;
}

// Cuenta leída con bloqueo para editarla o desactivarla.
export interface CuentaBloqueada {
  id: number;
  usuario: string;
  perfilId: number;
  rolPerfil: Rol;
  estado: 'ACTIVA' | 'INACTIVA';
  version: number;
  // null para las cuentas de prueba sin empleado vinculado.
  rolEmpleado: Rol | null;
}

export const MSG_158 = 'Debe seleccionar un perfil válido para la cuenta.';

// VAL-CONTRASENA (ILA-0067 e ILA-0069); bcrypt solo usa los primeros 72 bytes.
function validarLongitudContrasena(contrasena: string): void {
  if (contrasena.length < LONGITUD_MINIMA_CONTRASENA || Buffer.byteLength(contrasena) > 72) {
    throw new ErrorDominio(
      'VAL-CONTRASENA',
      `La contraseña debe tener entre ${LONGITUD_MINIMA_CONTRASENA} y 72 caracteres.`,
      'contrasena',
    );
  }
}

// ILA-0069 paso 5: confirmación (MSG-157) y perfil (MSG-158); la contraseña vacía no se cambia.
export function validarActualizacionCuenta(entrada: Record<string, unknown>): DatosActualizacionCuenta {
  const contrasena = typeof entrada.contrasena === 'string' ? entrada.contrasena : '';
  const confirmacion = typeof entrada.confirmacion === 'string' ? entrada.confirmacion : '';

  if ((contrasena || confirmacion) && contrasena !== confirmacion) {
    throw new ErrorDominio(
      'MSG-157',
      'La nueva contraseña y su confirmación no coinciden. Verifique e intente nuevamente.',
      'confirmacion',
    );
  }
  if (contrasena) validarLongitudContrasena(contrasena);

  const perfilId = id(texto(entrada.perfilId));
  if (!perfilId) throw new ErrorDominio('MSG-158', MSG_158, 'perfilId');
  const version = Number(texto(entrada.version));
  if (!Number.isInteger(version) || version < 1) throw errorCuentaModificada();
  return { perfilId, contrasena: contrasena || null, version };
}

// MSG-158 también cuando el perfil no existe o no es del rol del empleado.
export const errorPerfilNoValidoCuenta = () => new ErrorDominio('MSG-158', MSG_158, 'perfilId');

export const errorCuentaInexistente = () => new ErrorDominio('NO-ENCONTRADO', 'La cuenta de usuario no existe.');

// CU-SEG-05 6.a: la ficha no da código ni texto literal.
export const errorCuentaModificada = () =>
  new ErrorConflicto(
    'CUENTA-MODIFICADA',
    'Otro usuario modificó esta cuenta mientras la editaba. Cierre la ventana y vuelva a abrirla para ver los datos actuales.',
  );

// RN-SEG-10: siempre debe quedar al menos una cuenta activa de Gerente.
export const errorUltimoGerente = () =>
  new ErrorConflicto(
    'ULTIMO-GERENTE',
    'Debe quedar al menos una cuenta activa con perfil de Gerente. Asigne ese perfil a otra cuenta antes de continuar.',
    'perfilId',
  );

// ---------------- ILA-0070 Desactivar cuenta ----------------

// MSG-160: la propia cuenta del actor o una ya inactiva.
export const errorCuentaNoDesactivable = () =>
  new ErrorConflicto(
    'MSG-160',
    'No es posible desactivar esta cuenta: corresponde a su propio usuario o ya se encuentra inactiva.',
  );

// CU-SEG-06 / RN-SEG-10: misma regla que ILA-0069, sin campo de formulario.
export const errorUltimoGerenteDesactivar = () =>
  new ErrorConflicto(
    'ULTIMO-GERENTE',
    'No es posible desactivar la última cuenta activa con perfil de Gerente. Asigne ese perfil a otra cuenta antes de continuar.',
  );
