import type { DatosEmpleado, DetalleEmpleado, FilaEmpleado } from './Empleado';

// Repositorio transaccional de Tab_empleado y Tab_sueldo_empleado (MOD-07).
export interface RepositorioPersonal {
  // ILA-0027 paso 9: ¿otro empleado tiene ya este DNI?
  existeDni(dni: string): Promise<boolean>;
  // ILA-0027 paso 10: INSERT del empleado; devuelve id y código (EMP-XXXX).
  registrar(datos: DatosEmpleado): Promise<{ id: number; codigo: string }>;
  // Sueldo vigente del empleado (Vista Lógica Fig08: un único sueldo vigente).
  registrarSueldoVigente(empleadoId: number, monto: number): Promise<number>;
}

// Consultas de solo lectura de Gestión de Personal (ILA-0028).
export interface ConsultaPersonal {
  // TBL-25 por código ascendente; con criterio, coincidencia parcial en nombre, DNI o cargo.
  listar(criterio?: string): Promise<FilaEmpleado[]>;
  // MOD-08: detalle con el sueldo vigente.
  detalle(empleadoId: number): Promise<DetalleEmpleado | null>;
}
