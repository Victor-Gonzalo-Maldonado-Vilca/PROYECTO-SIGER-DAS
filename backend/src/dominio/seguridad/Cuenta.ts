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
  // bcrypt solo usa los primeros 72 bytes: más largo daría una falsa sensación de seguridad.
  if (contrasena.length < LONGITUD_MINIMA_CONTRASENA || Buffer.byteLength(contrasena) > 72) {
    throw new ErrorDominio(
      'VAL-CONTRASENA',
      `La contraseña debe tener entre ${LONGITUD_MINIMA_CONTRASENA} y 72 caracteres.`,
      'contrasena',
    );
  }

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
