import type { TipoVehiculo } from '../ventas/Moto';
import type { DatosGasto, GastoOperativo } from './GastoOperativo';
import type { AreaNegocio, DatosIngreso, Ingreso } from './Ingreso';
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

/** Repositorio transaccional de Tab_ING (MOD-09). */
export interface RepositorioIngresos {
  area(areaId: number): Promise<AreaNegocio | null>;
  /** Bloquea al empleado hasta el COMMIT para que no se dé de baja a la vez. */
  esMecanico(empleadoId: number): Promise<boolean>;
  hayMecanicos(): Promise<boolean>;
  registrar(datos: DatosIngreso): Promise<{ id: number; codigo: string }>;
  /** Lee el ingreso bloqueándolo (FOR UPDATE) hasta el COMMIT. */
  bloquear(ingresoId: number): Promise<Ingreso | null>;
  eliminar(ingresoId: number): Promise<void>;
}

/** Fila de TBL-28 y TBL-31. */
export interface FilaIngreso {
  id: number;
  codigo: string;
  fecha: string;
  area: string;
  monto: number;
  concepto: string;
}

/** Fila de TBL-29. */
export interface TotalArea {
  areaId: number;
  area: string;
  total: number;
}

export interface FiltroTotales {
  desde: string;
  hasta: string;
  areaId?: number;
}

export interface Mecanico {
  id: number;
  nombre: string;
}

/** Fila de TBL-30 y TBL-38. */
export interface IngresoMecanico {
  empleadoId: number;
  mecanico: string;
  servicios: number;
  total: number;
}

export interface FiltroPorMecanico {
  desde: string;
  hasta: string;
  empleadoId?: number;
}

/** Consultas de solo lectura (ILA-0058, ILA-0059 e INP-69). */
export interface ConsultaIngresos {
  listar(texto?: string): Promise<FilaIngreso[]>;
  areas(): Promise<AreaNegocio[]>;
  mecanicos(): Promise<Mecanico[]>;
  porMecanico(filtro: FiltroPorMecanico): Promise<IngresoMecanico[]>;
  totales(filtro: FiltroTotales): Promise<TotalArea[]>;
}

/** Totales del período; null cuando no hay registros (ILA-0043). */
export interface ConsultaUtilidad {
  /** gastos son los operativos; sueldos, los pagos de planilla del período. */
  totales(desde: string, hasta: string): Promise<{ ingresos: number | null; gastos: number | null; sueldos: number | null }>;
}

/** Fila de TBL-43 (ILA-0065). */
export interface ModeloVendido {
  marca: string;
  modelo: string;
  tipoVehiculo: TipoVehiculo;
  unidades: number;
  monto: number;
}

export interface ConsultaModelosVendidos {
  /** Sin tipo, incluye todos los vehículos (SEL-36 «Todos»). */
  ranking(desde: string, hasta: string, tipo?: TipoVehiculo): Promise<ModeloVendido[]>;
}

/** Fila de TBL-42 (ILA-0064). */
export interface ProductoVendido {
  codigo: string;
  nombre: string;
  categoria: string;
  cantidad: number;
  monto: number;
}

export interface ConsultaProductosVendidos {
  /** Sin categoría, incluye todas (SEL-34 «Todas las categorías»). */
  ranking(desde: string, hasta: string, categoriaId?: number): Promise<ProductoVendido[]>;
  categorias(): Promise<{ id: number; nombre: string }[]>;
}
