import type { DatosTipoTransaccion, EstadoTipoTransaccion, TipoTransaccionNegocio } from './TipoTransaccionNegocio';

/** Repositorio transaccional de Tab_tipo_transaccion (MOD-09). */
export interface RepositorioTiposTransaccion {
  /** Sin distinguir mayúsculas; `excluirId` omite el registro que se edita. */
  existeNombre(nombre: string, excluirId?: number): Promise<boolean>;
  registrar(datos: DatosTipoTransaccion): Promise<{ id: number; codigo: string }>;
  /** Lee el tipo bloqueándolo (FOR UPDATE) hasta el COMMIT. */
  bloquear(tipoId: number): Promise<TipoTransaccionNegocio | null>;
  /** Devuelve la nueva versión. */
  actualizar(tipoId: number, datos: DatosTipoTransaccion): Promise<number>;
  /** ILA-0011 paso 13: operaciones comerciales que impiden la baja. */
  tieneOperacionesActivas(tipoId: number): Promise<boolean>;
  eliminar(tipoId: number): Promise<void>;
}

/** INP-12 y SEL-07. */
export interface FiltroTiposTransaccion {
  nombre?: string;
  estado?: EstadoTipoTransaccion;
}

/** Consultas de solo lectura (ILA-0009). */
export interface ConsultaTiposTransaccion {
  listar(filtro: FiltroTiposTransaccion): Promise<TipoTransaccionNegocio[]>;
  detalle(tipoId: number): Promise<TipoTransaccionNegocio | null>;
}
