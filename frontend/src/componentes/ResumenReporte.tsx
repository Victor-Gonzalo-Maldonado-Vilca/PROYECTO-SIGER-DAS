import { StatCard, StatGroup } from '@/componentes/StatCard';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import { cn } from '@/lib/utils';
import type { ReporteGenerado } from '../tipos';
import { TablaMecanicos } from './TablaMecanicos';

// ILA-0060: TBL-37, GRF-01 y TBL-38.

const soles = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const tonoUtilidad = (n: number) => (n < 0 ? 'text-destructive' : n > 0 ? 'text-success' : undefined);

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 break-inside-avoid">
      <h3 data-slot="titulo-bloque" className="text-base font-semibold">{titulo}</h3>
      {children}
    </section>
  );
}

export function ResumenReporte({ reporte }: { reporte: Pick<ReporteGenerado, 'detalle' | 'rendimiento' | 'rendimientoActual'> }) {
  // Se suma en céntimos para no arrastrar error de coma flotante.
  const total = (campo: 'ingresos' | 'egresos' | 'utilidad') =>
    reporte.detalle.reduce((suma, f) => suma + Math.round(f[campo] * 100), 0) / 100;
  const areas = reporte.detalle.filter((f) => f.areaId !== null);
  const ingresos = total('ingresos');
  const utilidad = total('utilidad');
  const margen = ingresos === 0 ? null : Math.round((utilidad / ingresos) * 100);

  return (
    <div className="flex flex-col gap-8">
      <StatGroup>
        <StatCard etiqueta="Ingresos" valor={soles(ingresos)} />
        <StatCard etiqueta="Egresos" valor={soles(total('egresos'))} />
        <StatCard
          etiqueta="Utilidad"
          valor={<span className={tonoUtilidad(utilidad)}>{soles(utilidad)}</span>}
          detalle={margen === null ? undefined : `Margen de ${margen} % sobre los ingresos`}
        />
      </StatGroup>

      <Bloque titulo="Resumen por área">
        <div className="overflow-hidden rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Área</TableHead>
                <TableHead className="text-right">Ingresos</TableHead>
                <TableHead className="text-right">Egresos</TableHead>
                <TableHead className="text-right">Utilidad</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reporte.detalle.map((f) => (
                <TableRow key={f.areaId ?? f.area}>
                  <TableCell>{f.area}</TableCell>
                  <TableCell className="text-right">{soles(f.ingresos)}</TableCell>
                  <TableCell className="text-right">{soles(f.egresos)}</TableCell>
                  <TableCell className={cn('text-right', tonoUtilidad(f.utilidad))}>{soles(f.utilidad)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow className="font-semibold hover:bg-transparent">
                <TableCell>Total</TableCell>
                <TableCell className="text-right">{soles(ingresos)}</TableCell>
                <TableCell className="text-right">{soles(total('egresos'))}</TableCell>
                <TableCell className={cn('text-right', tonoUtilidad(utilidad))}>{soles(utilidad)}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      </Bloque>

      <Bloque titulo="Comparativo de ingresos por área">
        {ingresos === 0 ? (
          <p data-slot="texto" className="text-sm text-muted-foreground">No hay ingresos en el período del reporte.</p>
        ) : (
          <ul data-slot="barras" className="flex flex-col gap-3">
            {areas.map((f) => {
              const parte = Math.round((f.ingresos / ingresos) * 100);
              return (
                <li key={f.areaId} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm">
                  <span className="truncate">{f.area}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-muted print:border" aria-hidden="true">
                    <span className="block h-full rounded-full bg-primary print:bg-foreground" style={{ width: `${parte}%` }} />
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    <span className="text-foreground">{soles(f.ingresos)}</span> ({parte} %)
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Bloque>

      {reporte.rendimiento && (
        <Bloque titulo="Rendimiento por mecánico">
          {reporte.rendimientoActual && (
            <p data-slot="texto" className="text-sm text-muted-foreground">
              Este reporte no guardó el rendimiento: se muestra con los datos actuales.
            </p>
          )}
          <TablaMecanicos filas={reporte.rendimiento} />
        </Bloque>
      )}
    </div>
  );
}
