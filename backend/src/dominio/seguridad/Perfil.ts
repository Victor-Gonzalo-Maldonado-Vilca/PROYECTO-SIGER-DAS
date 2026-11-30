import { ErrorConflicto, ErrorDominio } from '../compartido/errores';
import { Modulos, Rol, type CodigoModulo } from './permisos';

// MOD-01 Perfiles de permisos (EDU-0008, Tab_PRF = tab_perfil_permiso + tab_perfil_modulo).

// Casilla de CHK-01 (Tab_modulo).
export interface ModuloCatalogo {
  codigo: CodigoModulo;
  nombre: string;
  esFinanciero: boolean;
  // RN-SEG-12 y decisión del integrante 2: financieros y MOD-01 solo para el rol Gerente.
  soloGerente: boolean;
}

// Fila de TBL-26.
export interface FilaPerfil {
  id: number;
  codigo: string;
  nombre: string;
  rol: Rol;
  descripcion: string | null;
  modulos: CodigoModulo[];
  // ILA-0033: bloqueo optimista al editar (script 025).
  version: number;
}

export interface DatosRegistroPerfil {
  nombre: string;
  rol: Rol;
  descripcion: string | null;
  modulos: string[];
}

const ROLES = Object.values(Rol) as string[];
const texto = (v: unknown) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');

// MSG-94 con el nombre del campo, como indica la ficha.
const obligatorio = (campo: string, etiqueta: string) =>
  new ErrorDominio('MSG-94', `El campo ${etiqueta} es obligatorio. Por favor, complételo para continuar.`, campo);

export const errorSinModulos = (accion: 'registrado' | 'guardado' = 'registrado') =>
  new ErrorDominio(
    'MSG-95',
    `Debe habilitar al menos un módulo para el perfil de permisos. Un perfil sin módulos asignados no puede ser ${accion}.`,
    'modulos',
  );

// MSG-96 (también lo devuelve el índice único ante registros simultáneos).
export const errorPerfilDuplicado = () =>
  new ErrorConflicto(
    'MSG-96',
    'Ya existe un perfil de permisos registrado con el nombre ingresado. Por favor, utilice un nombre diferente para evitar la duplicidad en el catálogo.',
    'nombre',
  );

// ESP-0031 paso 7 (sin código en la ficha).
export const errorFinancieroSoloGerente = () =>
  new ErrorDominio('FINANCIERO-SOLO-GERENTE', 'Los módulos financieros solo pueden habilitarse para el rol Gerente.', 'modulos');

// Decisión del integrante 2: quien tiene MOD-01 puede crear perfiles y cuentas de Gerente.
export const errorSeguridadSoloGerente = () =>
  new ErrorDominio(
    'SEGURIDAD-SOLO-GERENTE',
    'El módulo Seguridad y Permisos solo puede habilitarse para el rol Gerente.',
    'modulos',
  );

export const esSoloGerente = (codigo: string, esFinanciero: boolean) => esFinanciero || codigo === Modulos.SEGURIDAD;

// ILA-0031 pasos 14 y 15: obligatorios (MSG-94) y al menos un módulo (MSG-95); el resto se valida contra Tab_modulo.
export function validarRegistroPerfil(entrada: Record<string, unknown>): DatosRegistroPerfil {
  const nombre = texto(entrada.nombre);
  const rol = texto(entrada.rol);
  const descripcion = texto(entrada.descripcion);
  if (!nombre) throw obligatorio('nombre', 'Nombre del Perfil');
  if (!rol) throw obligatorio('rol', 'Rol Asociado');
  if (!ROLES.includes(rol)) throw new ErrorDominio('VAL-PERFIL', 'El rol asociado debe ser Gerente, Vendedor o Mecánico.', 'rol');
  validarNombreYDescripcion(nombre, descripcion);
  const modulos = leerModulos(entrada.modulos);
  if (modulos.length === 0) throw errorSinModulos();
  return { nombre, rol: rol as Rol, descripcion: descripcion || null, modulos };
}

const leerModulos = (valor: unknown) =>
  [...new Set((Array.isArray(valor) ? valor : []).filter((m): m is string => typeof m === 'string'))];

function validarNombreYDescripcion(nombre: string, descripcion: string): void {
  if (nombre.length > 60) throw new ErrorDominio('VAL-PERFIL', 'El nombre del perfil admite como máximo 60 caracteres.', 'nombre');
  if (descripcion.length > 200) {
    throw new ErrorDominio('VAL-PERFIL', 'La descripción admite como máximo 200 caracteres.', 'descripcion');
  }
}

// ESP-0031 paso 7 / RN-SEG-12: los módulos existen y los restringidos solo van con el rol Gerente.
export function validarModulosPerfil(rol: Rol, modulos: string[], catalogo: ModuloCatalogo[]): CodigoModulo[] {
  const elegidos = modulos.map((codigo) => catalogo.find((m) => m.codigo === codigo));
  if (elegidos.some((m) => !m)) throw new ErrorDominio('VAL-PERFIL', 'Uno de los módulos seleccionados no existe.', 'modulos');
  const validos = elegidos as ModuloCatalogo[];
  if (rol !== Rol.GERENTE) {
    if (validos.some((m) => m.esFinanciero)) throw errorFinancieroSoloGerente();
    if (validos.some((m) => m.soloGerente)) throw errorSeguridadSoloGerente();
  }
  return validos.map((m) => m.codigo);
}

// ILA-0032 (ESP-0032 paso 2): INP-58 ausente lista todo; presente pero vacío detiene la búsqueda.
export function leerCriterioPerfiles(valor: unknown): string | undefined {
  if (valor === undefined) return undefined;
  const criterio = texto(valor);
  if (!criterio) throw new ErrorDominio('CRITERIO-VACIO', 'Debe ingresar un criterio de búsqueda válido.', 'criterio');
  if (criterio.length > 120) {
    throw new ErrorDominio('VAL-PERFIL', 'El criterio de búsqueda admite como máximo 120 caracteres.', 'criterio');
  }
  return criterio;
}

// ---------------- ILA-0033 Actualizar perfil ----------------

export interface DatosActualizacionPerfil {
  nombre: string;
  descripcion: string | null;
  modulos: string[];
  version: number;
}

// Perfil leído con bloqueo para editarlo; el rol no cambia (RN-SEG-14).
export interface PerfilBloqueado {
  id: number;
  codigo: string;
  nombre: string;
  rol: Rol;
  descripcion: string | null;
  modulos: CodigoModulo[];
  version: number;
}

// ILA-0033 pasos 13 y 14: nombre (MSG-94) y al menos un módulo (MSG-95, RN-SEG-15); el rol no se recibe.
export function validarActualizacionPerfil(entrada: Record<string, unknown>): DatosActualizacionPerfil {
  const nombre = texto(entrada.nombre);
  const descripcion = texto(entrada.descripcion);
  if (!nombre) throw obligatorio('nombre', 'Nombre del Perfil');
  validarNombreYDescripcion(nombre, descripcion);
  const modulos = leerModulos(entrada.modulos);
  if (modulos.length === 0) throw errorSinModulos('guardado');
  const version = Number(entrada.version);
  if (!Number.isInteger(version) || version < 1) throw errorPerfilModificado();
  return { nombre, descripcion: descripcion || null, modulos, version };
}

export const errorPerfilInexistente = () => new ErrorDominio('NO-ENCONTRADO', 'El perfil de permisos no existe.');

// RNF-0008: la ficha no da código ni texto literal.
export const errorPerfilModificado = () =>
  new ErrorConflicto(
    'PERFIL-MODIFICADO',
    'Otro usuario modificó este perfil mientras lo editaba. Cierre la ventana y vuelva a abrirla para ver los datos actuales.',
  );

// Decisión del integrante 2: siempre queda alguien que pueda administrar usuarios y perfiles.
export const errorSinAccesoSeguridad = () =>
  new ErrorConflicto(
    'SIN-ACCESO-SEGURIDAD',
    'Debe quedar al menos una cuenta activa con acceso a Seguridad y Permisos. Habilite ese módulo en otro perfil con cuentas activas antes de quitarlo de este.',
    'modulos',
  );

// ---------------- ILA-0034 Eliminar perfil ----------------

// RN-SEG-17: el perfil Gerente de fábrica no admite borrado físico.
export const PERFIL_PROTEGIDO = 'PRF-01';

export const errorPerfilProtegido = () =>
  new ErrorConflicto('PERFIL-PROTEGIDO', 'El perfil Gerente de fábrica está protegido por el sistema y no puede eliminarse.');

// MSG-101 al pulsar BTN-49 (ILA-0034 paso 6).
export const errorPerfilConCuentasActivas = () =>
  new ErrorConflicto(
    'MSG-101',
    'No es posible eliminar el perfil de permisos seleccionado porque existen usuarios activos asociados a este rol en el sistema. Por favor, reasigne dichos usuarios a otro perfil o desactívelos antes de proceder con la eliminación.',
  );

// MSG-101 al confirmar con BTN-50 (ESP-0034 paso 5, condición de carrera).
export const errorPerfilConCuentasActivasAlConfirmar = () =>
  new ErrorConflicto(
    'MSG-101',
    'No es posible eliminar el perfil: se detectaron usuarios activos asociados al rol durante la confirmación.',
  );

// Decisión del integrante 2: las cuentas desactivadas no se borran (RN-SEG-09) y siguen apuntando a su perfil.
export const errorPerfilConHistorial = () =>
  new ErrorConflicto(
    'PERFIL-CON-HISTORIAL',
    'No es posible eliminar el perfil de permisos porque está asignado a cuentas desactivadas, que se conservan como historial.',
  );
