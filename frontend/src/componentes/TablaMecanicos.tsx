import { DataTable, type Columna } from '@/componentes/DataTable';
import type { IngresoMecanico } from '../tipos';

const columnas: Columna<IngresoMecanico>[] = [
  { id: 'mecanico', header: 'Mecánico', accessorFn: (f) => f.mecanico },
  { id: 'servicios', header: 'Servicios atendidos', accessorFn: (f) => f.servicios, meta: { numerica: true } },
  { id: 'total', header: 'Monto', accessorFn: (f) => f.total, cell: ({ row }) => `S/ ${row.original.total.toFixed(2)}`, meta: { numerica: true } },
];

// TBL-30 (ILA-0058) y TBL-38 (ILA-0060).
export function TablaMecanicos({ filas }: { filas: IngresoMecanico[] }) {
  return <DataTable columnas={columnas} datos={filas} idDeFila={(f) => String(f.empleadoId)} vacio="No hay ingresos de taller en el período." />;
}
