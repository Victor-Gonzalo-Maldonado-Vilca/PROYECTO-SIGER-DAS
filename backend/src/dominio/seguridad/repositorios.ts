import type { CuentaBloqueada, EmpleadoSinCuenta, FilaCuenta, OpcionPerfil } from './Cuenta';
import type { FilaPerfil, ModuloCatalogo, PerfilBloqueado } from './Perfil';
import type { CodigoModulo, Rol } from './permisos';

// Empleado leído con bloqueo para crearle la cuenta (RN-SEG-05).
export interface EmpleadoParaCuenta {
  id: number;
  nombreCompleto: string;
  rol: Rol;
  usuarioId: number | null;
}

export interface NuevaCuenta {
  usuario: string;
  contrasenaHash: string;
  nombreCompleto: string;
  perfilId: number;
}

// Repositorio transaccional de Tab_USR (tab_usuario) y su vínculo con Tab_empleado (MOD-01).
export interface RepositorioCuentas {
  // ILA-0067: empleado con FOR UPDATE, para que dos registros simultáneos no le den dos cuentas.
  bloquearEmpleado(empleadoId: number): Promise<EmpleadoParaCuenta | null>;
  // SEL-37: perfil de Tab_PRF con su rol, o null si no existe.
  perfil(perfilId: number): Promise<OpcionPerfil | null>;
  // ILA-0067 paso 8: unicidad del nombre de usuario (sin distinguir mayúsculas).
  existeUsuario(usuario: string): Promise<boolean>;
  // ILA-0067 paso 9: INSERT con estado ACTIVA; devuelve el id.
  registrar(cuenta: NuevaCuenta): Promise<number>;
  // CU-SEG-03: tab_empleado.usuario_id (0..1).
  vincularEmpleado(empleadoId: number, usuarioId: number): Promise<void>;
  // ILA-0069 / ILA-0070: cuenta con FOR UPDATE, con el rol de su perfil y de su empleado.
  bloquearCuenta(usuarioId: number): Promise<CuentaBloqueada | null>;
  // RN-SEG-10: ids de las cuentas activas de Gerente, bloqueadas en orden de id ANTES que la cuenta editada
  // (dos ediciones simultáneas toman los bloqueos en el mismo orden y no se interbloquean).
  bloquearGerentesActivos(): Promise<number[]>;
  // ILA-0069 paso 6: perfil y, si llega, el nuevo hash; devuelve la nueva versión.
  actualizar(usuarioId: number, perfilId: number, contrasenaHash: string | null): Promise<number>;
  // ILA-0070 paso 9: estado INACTIVA y fecha de baja, sin borrar el registro; sube la versión.
  desactivar(usuarioId: number): Promise<void>;
}

// Consultas de solo lectura de Gestión de Usuarios (INT-067).
export interface ConsultaCuentas {
  // TBL-44: todas las cuentas, o las que coinciden con SEL-41 en nombre completo o usuario.
  listar(criterio?: string): Promise<FilaCuenta[]>;
  // Selector de empleado del formulario.
  empleadosSinCuenta(): Promise<EmpleadoSinCuenta[]>;
  // SEL-37.
  perfiles(): Promise<OpcionPerfil[]>;
}

export interface NuevoPerfil {
  nombre: string;
  rol: Rol;
  descripcion: string | null;
  modulos: CodigoModulo[];
}

// Repositorio transaccional de Tab_PRF (tab_perfil_permiso) y sus módulos (tab_perfil_modulo).
export interface RepositorioPerfiles {
  // CHK-01: catálogo de Tab_modulo.
  catalogoModulos(): Promise<ModuloCatalogo[]>;
  // ILA-0031 paso 16 / ILA-0033 paso 15: unicidad del nombre (sin distinguir mayúsculas), excluyendo el perfil editado.
  existeNombre(nombre: string, exceptoPerfilId?: number): Promise<boolean>;
  // ILA-0031 paso 17: INSERT del perfil con código PRF-NN y sus módulos.
  registrar(perfil: NuevoPerfil): Promise<{ id: number; codigo: string }>;
  // ILA-0033: ids de los perfiles con MOD-01, bloqueados en orden de id ANTES que el perfil editado
  // (dos ediciones simultáneas toman los bloqueos en el mismo orden y no se interbloquean).
  bloquearPerfilesConSeguridad(): Promise<number[]>;
  // ILA-0033 pasos 5 y 6: perfil con FOR UPDATE y sus módulos actuales.
  bloquearPerfil(perfilId: number): Promise<PerfilBloqueado | null>;
  // Cuentas ACTIVAS cuyo perfil está entre los indicados.
  contarCuentasActivas(perfilIds: number[]): Promise<number>;
  // ILA-0033 paso 16: nombre, descripción y módulos (rol inalterado); devuelve la nueva versión.
  actualizar(perfilId: number, nombre: string, descripcion: string | null, modulos: CodigoModulo[]): Promise<number>;
  // ILA-0034 paso 5: cuentas que usan ESE perfil (decisión del integrante 2), activas e inactivas.
  contarCuentasDelPerfil(perfilId: number): Promise<{ activas: number; inactivas: number }>;
  // ILA-0034 paso 10: DELETE del perfil; sus módulos se borran en cascada.
  eliminar(perfilId: number): Promise<void>;
}

// Consultas de solo lectura de Gestión de Permisos (INT-031).
export interface ConsultaPerfiles {
  // TBL-26 por código; con criterio, coincidencia parcial en nombre o rol (ILA-0032).
  listar(criterio?: string): Promise<FilaPerfil[]>;
  // CHK-01.
  modulos(): Promise<ModuloCatalogo[]>;
}
