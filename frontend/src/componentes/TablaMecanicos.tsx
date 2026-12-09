import { WrenchIcon } from 'lucide-react';
import type { IngresoMecanico } from '../tipos';
import { TablaDatos } from '@/componentes/TablaDatos';
import { TableCell, TableRow } from '@/componentes/ui/table';

// TBL-30 (ILA-0058) y TBL-38 (ILA-0060).
export function TablaMecanicos({ filas }: { filas: IngresoMecanico[] }) {
  return (
    <TablaDatos
      columnas={['Mecánico', 'Servicios atendidos', { contenido: 'Monto', className: 'text-right' }]}
      filas={filas.length}
      vacio={{ titulo: 'No hay ingresos de taller en el período.', icono: WrenchIcon }}
    >
      {filas.map((f) => (
        <TableRow key={f.empleadoId}>
          <TableCell>{f.mecanico}</TableCell>
          <TableCell className="tabular-nums">{f.servicios}</TableCell>
          <TableCell className="text-right tabular-nums">S/ {f.total.toFixed(2)}</TableCell>
        </TableRow>
      ))}
    </TablaDatos>
  );
}
