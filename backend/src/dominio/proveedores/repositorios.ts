import type { CambiosProveedor, DatosProveedor, Proveedor } from './Proveedor';

/** Repositorio transaccional de Tab_proveedor (MOD-06). */
export interface RepositorioProveedores {
  existeRuc(ruc: string): Promise<boolean>;
  existeRubro(rubroId: number): Promise<boolean>;
  registrar(datos: DatosProveedor): Promise<{ id: number; codigo: string }>;
  /** Lee el proveedor bloqueándolo (FOR UPDATE) hasta el COMMIT. */
  bloquear(proveedorId: number): Promise<Proveedor | null>;
  /** Devuelve la nueva versión. */
  actualizar(proveedorId: number, cambios: CambiosProveedor): Promise<number>;
  /** ILA-0026 paso 5: dependencias que impiden la baja. */
  tieneOperacionesActivas(proveedorId: number): Promise<boolean>;
  eliminar(proveedorId: number): Promise<void>;
}

export interface Rubro {
  id: number;
  nombre: string;
}

/** Fila de TBL-24 y del detalle (MOD-05 modal). */
export interface FilaProveedor extends Proveedor {
  rubro: string;
}

/** Consultas de solo lectura (ILA-0024). */
export interface ConsultaProveedores {
  listar(texto?: string): Promise<FilaProveedor[]>;
  detalle(proveedorId: number): Promise<FilaProveedor | null>;
  rubros(): Promise<Rubro[]>;
}
