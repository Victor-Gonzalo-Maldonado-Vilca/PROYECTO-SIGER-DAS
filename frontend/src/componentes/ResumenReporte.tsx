import { Campo, REJILLA } from '@/componentes/Campo';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import type { ReporteGenerado } from '../tipos';
import { TablaMecanicos } from './TablaMecanicos';

// ILA-0060: TBL-37, GRF-01 y TBL-38.

const soles = (n: number) => `S/ ${n.toFixed(2)}`;

export function ResumenReporte({ reporte }: { reporte: Pick<ReporteGenerado, 'detalle' | 'rendimiento' | 'rendimientoActual'> }) {
  // Se suma en céntimos para no arrastrar error de coma flotante.
  const total = (campo: 'ingresos' | 'egresos' | 'utilidad') =>
    reporte.detalle.reduce((suma, f) => suma + Math.round(f[campo] * 100), 0) / 100;
  const areas = reporte.detalle.filter((f) => f.areaId !== null);
  const ingresos = total('ingresos');

  return (
    <>
      <h3 data-slot="titulo-bloque" className="text-base font-semibold">Resumen por área</h3>
      <div className="overflow-hidden rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Área</TableHead>
              <TableHead className="text-right tabular-nums">Ingresos</TableHead>
              <TableHead className="text-right tabular-nums">Egresos</TableHead>
              <TableHead className="text-right tabular-nums">Utilidad</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reporte.detalle.map((f) => (
              <TableRow key={f.areaId ?? f.area}>
                <TableCell>{f.area}</TableCell>
                <TableCell className="text-right tabular-nums">{soles(f.ingresos)}</TableCell>
                <TableCell className="text-right tabular-nums">{soles(f.egresos)}</TableCell>
                <TableCell className="text-right tabular-nums">{soles(f.utilidad)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow className="font-semibold">
              <TableCell>Total</TableCell>
              <TableCell className="text-right tabular-nums">{soles(ingresos)}</TableCell>
              <TableCell className="text-right tabular-nums">{soles(total('egresos'))}</TableCell>
              <TableCell className="text-right tabular-nums">{soles(total('utilidad'))}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>

      <h3 data-slot="titulo-bloque" className="text-base font-semibold">Comparativo de ingresos por área</h3>
      {ingresos === 0 ? (
        <p data-slot="texto" className="text-sm text-muted-foreground">No hay ingresos en el período del reporte.</p>
      ) : (
        <div className={REJILLA}>
          {areas.map((f) => (
            <Campo key={f.areaId} etiqueta={`${f.area}: ${soles(f.ingresos)} (${Math.round((f.ingresos / ingresos) * 100)} %)`}>
              <meter className="h-4 w-full" min={0} max={ingresos} value={f.ingresos} />
            </Campo>
          ))}
        </div>
      )}

      {reporte.rendimiento && (
        <>
          <h3 data-slot="titulo-bloque" className="text-base font-semibold">Rendimiento por mecánico</h3>
          {reporte.rendimientoActual && (
            <p data-slot="texto" className="text-sm text-muted-foreground">
              Este reporte no guardó el rendimiento: se muestra con los datos actuales.
            </p>
          )}
          <TablaMecanicos filas={reporte.rendimiento} />
        </>
      )}
    </>
  );
}
