import type { EmpleadoSinCuenta, FilaCuenta, OpcionPerfil } from './Cuenta';
import type { Rol } from './permisos';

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
