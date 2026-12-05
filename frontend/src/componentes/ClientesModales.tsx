import { useState } from 'react';
import { EstadoClienteBadge, fecha } from '@/componentes/ClientesComun';
import { Codigo } from '@/componentes/celdas';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { PageTabs } from '@/componentes/PageTabs';
import { DetailList, DetailSheet } from '@/componentes/SidePanel';
import { StatusBadge } from '@/componentes/StatusBadge';
import type { Cliente, HistorialCliente } from '../tipos';

const soles = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const legible = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ');

type Pestana = 'vehiculos' | 'ordenes' | 'proformas' | 'comprobantes';
const PESTANAS: Array<{ clave: Pestana; titulo: string }> = [
  { clave: 'vehiculos', titulo: 'Vehículos' },
  { clave: 'ordenes', titulo: 'Mantenimientos / Reparaciones' },
  { clave: 'proformas', titulo: 'Proformas' },
  { clave: 'comprobantes', titulo: 'Comprobantes' },
];

// INT_051_DETALLE: solo lectura (RN-CLI-03).
export function DetalleCliente({ cliente, cerrar }: { cliente: Cliente; cerrar: () => void }) {
  return (
    <DetailSheet abierto titulo="Ficha del cliente" alCerrar={cerrar}>
      <DetailList
        datos={[
          { etiqueta: 'Documento', valor: cliente.numeroDocumento ? `${cliente.tipoDocumento} ${cliente.numeroDocumento}` : 'Sin documento' },
          { etiqueta: cliente.tipoDocumento === 'RUC' ? 'Razón social' : 'Nombres y apellidos', valor: cliente.nombre },
          { etiqueta: 'Teléfono', valor: cliente.telefono ?? '—' },
          { etiqueta: 'Correo', valor: cliente.correo ?? '—' },
          { etiqueta: 'Dirección', valor: cliente.direccion ?? '—' },
          { etiqueta: 'Estado', valor: <EstadoClienteBadge estado={cliente.estado} /> },
          { etiqueta: 'Registrado el', valor: fecha(cliente.fechaRegistro) },
        ]}
      />
    </DetailSheet>
  );
}

// INT-055: historial vehicular y comercial (CU-CLI-05).
export function HistorialDelCliente({ historial, cerrar }: { historial: HistorialCliente; cerrar: () => void }) {
  // El historial se monta al abrir, así que siempre empieza en Vehículos.
  const [pestana, setPestana] = useState<Pestana>('vehiculos');

  return (
    <DetailSheet
      abierto
      ancho="xl"
      alCerrar={cerrar}
      titulo={
        <>
          Historial de {historial.cliente.nombre} <EstadoClienteBadge estado={historial.cliente.estado} />
        </>
      }
    >
      <PageTabs
        etiqueta="Secciones del historial"
        pestanas={PESTANAS.map((p) => ({ valor: p.clave, etiqueta: p.titulo, contador: historial[p.clave].length }))}
        valor={pestana}
        alCambiar={(v) => setPestana(v as Pestana)}
      >
        <TablaHistorial historial={historial} pestana={pestana} />
      </PageTabs>
    </DetailSheet>
  );
}

type Vehiculo = HistorialCliente['vehiculos'][number];
type Orden = HistorialCliente['ordenes'][number];
type Proforma = HistorialCliente['proformas'][number];
type Comprobante = HistorialCliente['comprobantes'][number];

const origen = (v: Vehiculo) =>
  v.origen === 'COMPRA'
    ? `Comprada (${v.nroVenta}${v.fechaVenta ? `, ${fecha(v.fechaVenta)}` : ''})`
    : 'Atendida en el taller';

const VEHICULOS: Columna<Vehiculo>[] = [
  {
    id: 'placa',
    header: 'Placa',
    accessorFn: (v) => v.placa ?? 'Sin placa',
    cell: ({ row }) => (row.original.placa ? <Codigo>{row.original.placa}</Codigo> : <span className="text-muted-foreground">Sin placa</span>),
  },
  { id: 'moto', header: 'Marca / Modelo', accessorFn: (v) => [v.marca, v.modelo].filter(Boolean).join(' ') || '—' },
  { id: 'anio', header: 'Año', accessorFn: (v) => v.anio ?? '—', meta: { numerica: true } },
  { id: 'color', header: 'Color', accessorFn: (v) => v.color ?? '—' },
  { id: 'origen', header: 'Origen', accessorFn: origen },
];

const ORDENES: Columna<Orden>[] = [
  { id: 'nroOrden', header: 'N.° orden', accessorFn: (o) => o.nroOrden, cell: ({ row }) => <Codigo>{row.original.nroOrden}</Codigo> },
  { id: 'fecha', header: 'Fecha', accessorFn: (o) => o.fechaRecepcion, cell: ({ row }) => fecha(row.original.fechaRecepcion) },
  { id: 'placa', header: 'Placa', accessorFn: (o) => o.placa ?? '—' },
  { id: 'tipo', header: 'Tipo', accessorFn: (o) => legible(o.tipoServicio) },
  { id: 'descripcion', header: 'Descripción', accessorFn: (o) => o.descripcion, meta: { clase: 'min-w-60 whitespace-normal' } },
  {
    id: 'estado',
    header: 'Estado',
    accessorFn: (o) => legible(o.estado),
    cell: ({ row }) => <StatusBadge estado={row.original.estado}>{legible(row.original.estado)}</StatusBadge>,
  },
];

const PROFORMAS: Columna<Proforma>[] = [
  { id: 'id', header: 'N.°', accessorFn: (p) => p.id, cell: ({ row }) => <Codigo>{row.original.id}</Codigo> },
  { id: 'fecha', header: 'Fecha', accessorFn: (p) => p.fecha, cell: ({ row }) => fecha(row.original.fecha) },
  { id: 'orden', header: 'Orden', accessorFn: (p) => p.nroOrden ?? '—' },
  {
    id: 'total',
    header: 'Total',
    accessorFn: (p) => p.total,
    sortingFn: 'basic',
    meta: { numerica: true },
    cell: ({ row }) => soles(row.original.total),
  },
  { id: 'estado', header: 'Estado', accessorFn: (p) => legible(p.estado) },
];

const COMPROBANTES: Columna<Comprobante>[] = [
  { id: 'comprobante', header: 'Comprobante', accessorFn: (c) => `${legible(c.tipo)} ${c.numero}` },
  { id: 'fecha', header: 'Fecha', accessorFn: (c) => c.fechaEmision, cell: ({ row }) => fecha(row.original.fechaEmision) },
  { id: 'transaccion', header: 'Transacción', accessorFn: (c) => c.transaccion },
  {
    id: 'total',
    header: 'Total',
    accessorFn: (c) => c.montoTotal,
    sortingFn: 'basic',
    meta: { numerica: true },
    cell: ({ row }) => soles(row.original.montoTotal),
  },
  {
    id: 'estado',
    header: 'Estado',
    accessorFn: (c) => legible(c.estado),
    cell: ({ row }) => <StatusBadge estado={row.original.estado}>{legible(row.original.estado)}</StatusBadge>,
  },
];

function TablaHistorial({ historial, pestana }: { historial: HistorialCliente; pestana: Pestana }) {
  if (historial[pestana].length === 0) {
    return (
      <p data-slot="nota" className="text-sm text-muted-foreground">
        No se registran operaciones en este rubro.
      </p>
    );
  }

  // key por pestaña: cada tabla conserva su propio orden y página.
  if (pestana === 'vehiculos') {
    return <DataTable key={pestana} columnas={VEHICULOS} datos={historial.vehiculos} idDeFila={(v) => String(v.motoId)} />;
  }
  if (pestana === 'ordenes') {
    return <DataTable key={pestana} columnas={ORDENES} datos={historial.ordenes} idDeFila={(o) => String(o.id)} />;
  }
  if (pestana === 'proformas') {
    return <DataTable key={pestana} columnas={PROFORMAS} datos={historial.proformas} idDeFila={(p) => String(p.id)} />;
  }
  return <DataTable key={pestana} columnas={COMPROBANTES} datos={historial.comprobantes} idDeFila={(c) => String(c.id)} />;
}
