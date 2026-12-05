import { DataTable, type Columna } from '@/componentes/DataTable';
import { SEMAFORO } from '@/componentes/InventarioComun';
import { Modal } from '@/componentes/Modal';
import { Acciones } from '@/componentes/Panel';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Button } from '@/componentes/ui/button';
import type { MovimientoKardex, Producto } from '../tipos';

const fechaHora = (iso: string) => new Date(iso).toLocaleString('es-PE');

const referencia = (m: MovimientoKardex) =>
  m.ordenServicio
    ? m.tipo === 'ENTRADA'
      ? `Devolución de la orden ${m.ordenServicio}`
      : `Orden de servicio ${m.ordenServicio}`
    : m.destino
      ? `${m.destinoTipo === 'MECANICO' ? 'Mecánico' : 'Cliente'}: ${m.destino}`
      : (m.observacion ?? '—');

const COLUMNAS: Columna<MovimientoKardex>[] = [
  { id: 'fecha', header: 'Fecha', accessorFn: (m) => m.fecha, cell: ({ row }) => fechaHora(row.original.fecha) },
  {
    id: 'movimiento',
    header: 'Movimiento',
    accessorFn: (m) => m.tipo,
    cell: ({ row: { original: m } }) => <StatusBadge estado={m.tipo}>{m.tipo === 'ENTRADA' ? 'Entrada' : 'Salida'}</StatusBadge>,
  },
  {
    id: 'cantidad',
    header: 'Cantidad',
    accessorFn: (m) => (m.tipo === 'ENTRADA' ? m.cantidad : -m.cantidad),
    sortingFn: 'basic',
    meta: { numerica: true },
    cell: ({ row: { original: m } }) => (m.tipo === 'ENTRADA' ? `+${m.cantidad}` : `−${m.cantidad}`),
  },
  { id: 'saldo', header: 'Saldo', accessorFn: (m) => m.stockResultante, sortingFn: 'basic', meta: { numerica: true } },
  {
    id: 'referencia',
    header: 'Destino / referencia',
    accessorFn: referencia,
    meta: { clase: 'min-w-60 whitespace-normal' },
    cell: ({ row: { original: m } }) => (
      <>
        {referencia(m)}
        {m.destino && m.observacion && <span className="text-muted-foreground"> · {m.observacion}</span>}
      </>
    ),
  },
  { id: 'responsable', header: 'Responsable', accessorFn: (m) => m.usuario },
];

// MOD-23: kardex del producto (TBL-48).
export function ModalKardex({
  producto, movimientos, cerrar,
}: {
  producto: Producto;
  movimientos: MovimientoKardex[];
  cerrar: () => void;
}) {
  return (
    <Modal
      soloLectura
      amplio
      alCerrar={cerrar}
      titulo={
        <>
          Kardex de {producto.nombre}{' '}
          <StatusBadge estado={producto.semaforo}>
            Stock {producto.stockActual} · {SEMAFORO[producto.semaforo]}
          </StatusBadge>
        </>
      }
    >
      {movimientos.length === 0 ? (
        <p data-slot="nota" className="text-sm text-muted-foreground">
          MSG-173: El producto no registra movimientos.
        </p>
      ) : (
        <DataTable columnas={COLUMNAS} datos={movimientos} idDeFila={(m) => String(m.id)} />
      )}
      <Acciones>
        <Button type="button" onClick={cerrar}>
          Cerrar
        </Button>
      </Acciones>
    </Modal>
  );
}
