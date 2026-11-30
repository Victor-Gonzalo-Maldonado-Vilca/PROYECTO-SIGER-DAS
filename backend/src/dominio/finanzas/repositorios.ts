import type { DatosGasto, GastoOperativo } from './GastoOperativo';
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

/** Repositorio transaccional de Tab_gasto_operativo (MOD-09). */
export interface RepositorioGastos {
  existeCategoria(categoriaId: number): Promise<boolean>;
  /** `usuarioId` queda como trazabilidad del gasto. */
  registrar(datos: DatosGasto, usuarioId: number): Promise<number>;
  /** Lee el gasto bloqueándolo (FOR UPDATE) hasta el COMMIT. */
  bloquear(gastoId: number): Promise<GastoOperativo | null>;
  /** Devuelve la nueva versión. */
  actualizar(gastoId: number, datos: DatosGasto): Promise<number>;
  eliminar(gastoId: number): Promise<void>;
}

export interface CategoriaGasto {
  id: number;
  nombre: string;
}

/** Fila de TBL-32. */
export interface FilaGasto extends GastoOperativo {
  categoria: string;
}

/** SEL-13 y SEL-14. */
export interface FiltroGastos {
  categoriaId?: number;
  desde?: string;
  hasta?: string;
}

/** Consultas de solo lectura (ILA-0040). */
export interface ConsultaGastos {
  listar(filtro: FiltroGastos): Promise<FilaGasto[]>;
  detalle(gastoId: number): Promise<FilaGasto | null>;
  categorias(): Promise<CategoriaGasto[]>;
}
