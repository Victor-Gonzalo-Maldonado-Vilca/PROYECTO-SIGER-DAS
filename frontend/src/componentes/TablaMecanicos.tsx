import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import type { IngresoMecanico } from '../tipos';

// TBL-30 (ILA-0058) y TBL-38 (ILA-0060).
export function TablaMecanicos({ filas }: { filas: IngresoMecanico[] }) {
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Mecánico</TableHead>
            <TableHead className="text-right">Servicios atendidos</TableHead>
            <TableHead className="text-right">Monto</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filas.length === 0 ? (
            <TableRow>
              <TableCell colSpan={3} className="text-muted-foreground">
                No hay ingresos de taller en el período.
              </TableCell>
            </TableRow>
          ) : (
            filas.map((f) => (
              <TableRow key={f.empleadoId}>
                <TableCell>{f.mecanico}</TableCell>
                <TableCell className="text-right">{f.servicios}</TableCell>
                <TableCell className="text-right">S/ {f.total.toFixed(2)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
