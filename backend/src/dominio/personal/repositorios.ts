import type { DatosEmpleado, FilaEmpleado } from './Empleado';

// Repositorio transaccional de Tab_empleado y Tab_sueldo_empleado (MOD-07).
export interface RepositorioPersonal {
  // ILA-0027 paso 9: ¿otro empleado tiene ya este DNI?
  existeDni(dni: string): Promise<boolean>;
  // ILA-0027 paso 10: INSERT del empleado; devuelve id y código (EMP-XXXX).
  registrar(datos: DatosEmpleado): Promise<{ id: number; codigo: string }>;
  // Sueldo vigente del empleado (Vista Lógica Fig08: un único sueldo vigente).
  registrarSueldoVigente(empleadoId: number, monto: number): Promise<number>;
}

// Consultas de solo lectura de Gestión de Personal (TBL-25).
export interface ConsultaPersonal {
  listar(): Promise<FilaEmpleado[]>;
}
