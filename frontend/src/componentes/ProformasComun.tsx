import { Codigo } from '@/componentes/celdas';
import { Mensaje } from '@/componentes/Mensaje';
import { TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import type { ErrorApi } from '../api/cliente';
import { importe } from '@/lib/formato';

export type Estado = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';
export const ESTADO: Record<Estado, string> = { PENDIENTE: 'Pendiente', APROBADA: 'Aprobada', RECHAZADA: 'Rechazada' };

export interface FilaProforma {
  id: number;
  nroProforma: string;
  ordenId: number | null;
  nroOrden: string | null;
  cliente: string;
  fecha: string;
  total: number;
  estado: Estado;
  facturada: boolean;
  editable: boolean;
  eliminable: boolean;
}

export interface Partida {
  tipo: 'REPUESTO' | 'SERVICIO';
  productoId: number | null;
  codigo: string | null;
  descripcion: string;
  cantidad: number;
  costoUnitario: number;
  subtotal: number;
}

export interface Detalle extends FilaProforma {
  version: number;
  clienteId: number;
  documentoCliente: string | null;
  placa: string | null;
  partidas: Partida[];
  subtotal: number;
  igv: number;
}

export interface OrdenPresupuestable {
  id: number;
  nroOrden: string;
  estado: string;
  cliente: string;
  placa: string | null;
}
export interface ClienteOpcion {
  id: number;
  nombre: string;
  documento: string | null;
}
export interface Repuesto {
  id: number;
  codigo: string;
  nombre: string;
  stockActual: number;
  precioVenta: number;
}

// Fila editable de TBL-13 (cantidades y costos como texto del formulario).
export interface FilaTBL13 {
  tipo: 'REPUESTO' | 'SERVICIO';
  productoId: number | null;
  codigo: string | null;
  descripcion: string;
  cantidad: string;
  costo: string;
}

export const soles = (n: number) => `S/ ${importe(n)}`;
const numero = (v: string) => {
  const n = Number(v.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};
export const subtotalFila = (f: FilaTBL13) => Math.round(numero(f.cantidad) * numero(f.costo) * 100) / 100;

// LBL-10: los precios incluyen IGV (igual que la boleta).
export function desglose(filas: FilaTBL13[]) {
  const total = Math.round(filas.reduce((s, f) => s + subtotalFila(f), 0) * 100) / 100;
  const subtotal = Math.round((total / 1.18) * 100) / 100;
  return { total, subtotal, igv: Math.round((total - subtotal) * 100) / 100 };
}

export function MensajeError({ error }: { error: ErrorApi }) {
  return (
    <Mensaje tono="error">
      {error.codigo && <strong>{error.codigo}: </strong>}
      {error.mensaje}
    </Mensaje>
  );
}

export const etiquetaTipo = (t: Partida['tipo']) => (t === 'REPUESTO' ? 'Repuesto' : 'Servicio');
export const CodigoPartida = ({ codigo }: { codigo: string | null }) => (codigo ? <Codigo>{codigo}</Codigo> : <span className="text-muted-foreground">—</span>);

export function EncabezadoPartidas({ acciones }: { acciones: boolean }) {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>Tipo</TableHead>
        <TableHead>Código</TableHead>
        <TableHead>Descripción</TableHead>
        <TableHead className="text-right">Cantidad</TableHead>
        <TableHead className="text-right">Costo unitario</TableHead>
        <TableHead className="text-right">Subtotal</TableHead>
        {acciones && (
          <TableHead>
            <span className="sr-only">Acciones</span>
          </TableHead>
        )}
      </TableRow>
    </TableHeader>
  );
}

// LBL-10 Costo total presupuestado
export function PieTotales({ t, extra }: { t: { subtotal: number; igv: number; total: number }; extra: number }) {
  const lineas = [
    ['Op. gravada', t.subtotal],
    ['IGV (18 %)', t.igv],
    ['Costo total presupuestado', t.total],
  ] as const;
  return (
    <TableFooter>
      {lineas.map(([etiqueta, valor], i) => (
        <TableRow key={etiqueta} className={i === 2 ? 'font-semibold' : undefined}>
          <TableCell colSpan={5}>{etiqueta}</TableCell>
          <TableCell className="text-right tabular-nums">{soles(valor)}</TableCell>
          {extra > 0 && <TableCell colSpan={extra} />}
        </TableRow>
      ))}
    </TableFooter>
  );
}
