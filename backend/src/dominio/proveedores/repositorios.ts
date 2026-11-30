import type { DatosProveedor } from './Proveedor';

/** Repositorio transaccional de Tab_proveedor (MOD-06). */
export interface RepositorioProveedores {
  existeRuc(ruc: string): Promise<boolean>;
  existeRubro(rubroId: number): Promise<boolean>;
  registrar(datos: DatosProveedor): Promise<{ id: number; codigo: string }>;
}
