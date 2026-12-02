/** EDU-0012: regla única de alertas de stock mínimo (ILA-0050 y ILA-0052), la usan todas las salidas y entradas. */
export type DecisionAlerta = 'GENERAR' | 'RESOLVER' | 'NADA';

export type EstadoAlerta = 'ACTIVA' | 'RESUELTA' | 'DESACTIVADA';

/** Sin umbral no hay alerta; stock <= umbral genera (si no hay activa); stock > umbral resuelve (si hay activa). */
export function decidirAlerta(stock: number, umbral: number | null, hayActiva: boolean): DecisionAlerta {
  if (umbral == null) return 'NADA';
  if (stock <= umbral) return hayActiva ? 'NADA' : 'GENERAR';
  return hayActiva ? 'RESOLVER' : 'NADA';
}

export interface NotificacionStock {
  codigo: 'MSG-136' | 'MSG-174';
  mensaje: string;
}

export const mensajeStockMinimo = (nombre: string): NotificacionStock => ({
  codigo: 'MSG-136',
  mensaje: `El producto ${nombre} ha alcanzado su stock mínimo configurado.`,
});

export const mensajeAlertaResuelta = (nombre: string): NotificacionStock => ({
  codigo: 'MSG-174',
  mensaje: `El stock del producto ${nombre} fue reabastecido y la alerta ha sido resuelta automáticamente.`,
});

/** MSG-137 */
export const MENSAJE_SIN_PRODUCTOS_COLOR = 'No se encontraron productos con el nivel de stock seleccionado.';
