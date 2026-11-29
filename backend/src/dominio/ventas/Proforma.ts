import { ErrorDominio } from '../compartido/errores';
import { calcularTotales } from '../comprobantes/Comprobante';

/**
 * EDU-0021 Gestión de Proformas (MOD-04) — ILA-0083 a ILA-0086 / CU-VEN-01 a CU-VEN-04.
 * Proforma (tab_P) ◆— DetalleProforma (tab_DP).
 */

/** SEL-09: estado de la proforma. */
export enum EstadoProforma {
  PENDIENTE = 'PENDIENTE',
  APROBADA = 'APROBADA',
  RECHAZADA = 'RECHAZADA',
}

export type TipoItemProforma = 'REPUESTO' | 'SERVICIO';

/** Partida tal como llega del formulario (TBL-13), ya validada. */
export interface PartidaSolicitada {
  tipo: TipoItemProforma;
  /** SEL-05: solo repuestos. */
  productoId: number | null;
  /** SEL-08: servicios en texto libre (no existe catálogo de servicios, ver README). */
  descripcion: string | null;
  /** INP-09 */
  cantidad: number;
  /** INP-24 «Costo unitario ajustado»: null = precio de venta vigente del repuesto. */
  costoUnitario: number | null;
}

/** Partida lista para grabar en tab_DP. */
export interface PartidaProforma {
  tipo: TipoItemProforma;
  productoId: number | null;
  codigo: string | null;
  descripcion: string;
  cantidad: number;
  costoUnitario: number;
  subtotal: number;
}

export const MAX_PARTIDAS = 60;

const texto = (v: unknown) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : v == null ? '' : String(v).trim());
const centimos = (n: number) => Math.round(n * 100) / 100;

const error = (mensaje: string, campo?: string) => new ErrorDominio('MSG-13', mensaje, campo);

function leerMonto(valor: unknown, campo: string): number | null {
  const t = texto(valor).replace(',', '.');
  if (t === '') return null;
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(t)) {
    throw error('El costo unitario debe ser un monto mayor o igual a cero con hasta dos decimales.', campo);
  }
  return Number(t);
}

/**
 * Pasos 5 a 8 de ILA-0083 y paso 7 de CU-VEN-01: al menos una partida (flujo 7.a),
 * cantidades enteras positivas, servicios con descripción y costo, sin repetir un
 * repuesto (su cantidad se modifica en la fila).
 */
export function validarPartidas(entrada: unknown): PartidaSolicitada[] {
  if (!Array.isArray(entrada) || entrada.length === 0) {
    throw error('El presupuesto debe contener al menos un ítem liquidable (repuesto o servicio).', 'items');
  }
  if (entrada.length > MAX_PARTIDAS) throw error(`La proforma admite como máximo ${MAX_PARTIDAS} partidas.`, 'items');

  const repuestos = new Set<number>();
  return entrada.map((bruto, i) => {
    const p = (bruto ?? {}) as Record<string, unknown>;
    const campo = `item-${i}`;
    const tipo = texto(p.tipo).toUpperCase();
    if (tipo !== 'REPUESTO' && tipo !== 'SERVICIO') throw error('Tipo de partida no válido.', campo);

    const cantidadTexto = texto(p.cantidad);
    const cantidad = Number(cantidadTexto);
    if (!/^\d{1,6}$/.test(cantidadTexto) || cantidad <= 0) {
      throw error('La cantidad de cada partida debe ser un número entero mayor que cero.', campo);
    }
    const costoUnitario = leerMonto(p.costoUnitario, campo);

    if (tipo === 'REPUESTO') {
      const productoId = Number(p.productoId);
      if (!Number.isInteger(productoId) || productoId <= 0) throw error('Seleccione el repuesto.', campo);
      if (repuestos.has(productoId)) {
        throw error('El repuesto ya está en la proforma. Modifique la cantidad en su fila.', campo);
      }
      repuestos.add(productoId);
      return { tipo, productoId, descripcion: null, cantidad, costoUnitario };
    }

    const descripcion = texto(p.descripcion);
    if (!descripcion) throw error('Ingrese la descripción del servicio.', campo);
    if (descripcion.length > 200) throw error('La descripción del servicio admite como máximo 200 caracteres.', campo);
    if (costoUnitario === null) throw error('Ingrese el costo del servicio.', campo);
    return { tipo, productoId: null, descripcion, cantidad, costoUnitario };
  });
}

/** Subtotal de la partida (cantidad × costo, a céntimos). */
export const subtotalPartida = (cantidad: number, costoUnitario: number) => centimos(cantidad * costoUnitario);

/**
 * «Calcular Subtotales e Impuestos en Tiempo Real» (incluido en CU-VEN-01 y CU-VEN-03):
 * LBL-10 costo total presupuestado. Los precios incluyen IGV, igual que la boleta.
 */
export function totalizar(partidas: Array<{ subtotal: number }>) {
  const total = centimos(partidas.reduce((s, p) => s + p.subtotal, 0));
  if (!(total > 0)) throw error('El total de la proforma debe ser mayor que cero.', 'items');
  return calcularTotales(total);
}

/** SEL-09 en la edición. */
export function leerEstadoProforma(valor: unknown): EstadoProforma {
  const e = texto(valor).toUpperCase();
  if (!(Object.values(EstadoProforma) as string[]).includes(e)) {
    throw new ErrorDominio('MSG-15', 'Seleccione un estado válido: Pendiente, Aprobada o Rechazada.', 'estado');
  }
  return e as EstadoProforma;
}

/** CU-VEN-03 precondición 2: solo la proforma Pendiente se edita. */
export const esEditable = (estado: EstadoProforma) => estado === EstadoProforma.PENDIENTE;

/** CU-VEN-04 precondición 2 / RN-VEN-06: Pendiente o Rechazada (nunca Aprobada). */
export const esEliminable = (estado: EstadoProforma) => estado !== EstadoProforma.APROBADA;
