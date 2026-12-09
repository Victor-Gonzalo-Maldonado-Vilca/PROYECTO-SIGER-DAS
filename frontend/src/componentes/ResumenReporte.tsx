import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import type { ReporteGenerado } from '../tipos';
import { TablaMecanicos } from './TablaMecanicos';
import { TablaDatos } from '@/componentes/TablaDatos';
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/componentes/ui/chart';
import { TableCell, TableRow } from '@/componentes/ui/table';

// ILA-0060: TBL-37, GRF-01 y TBL-38.

const formato = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const soles = (n: number) => `S/ ${formato.format(n)}`;

// Series en orden fijo (DESIGN.md §2, Gráficos): ingresos en la serie 1 y egresos en la 2.
const SERIES = {
  ingresos: { label: 'Ingresos', color: 'var(--chart-1)' },
  egresos: { label: 'Egresos', color: 'var(--chart-2)' },
} satisfies ChartConfig;

// Barra de proporción con rol meter: composición local en tokens, sin <meter> del navegador.
export function BarraProporcion({ etiqueta, valor, maximo }: { etiqueta: string; valor: number; maximo: number }) {
  const ancho = maximo > 0 ? Math.min(100, Math.max(0, (valor / maximo) * 100)) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm tabular-nums">{etiqueta}</span>
      <div
        role="meter"
        aria-label={etiqueta}
        aria-valuemin={0}
        aria-valuemax={maximo}
        aria-valuenow={valor}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${ancho}%` }} />
      </div>
    </div>
  );
}

export function ResumenReporte({ reporte }: { reporte: Pick<ReporteGenerado, 'detalle' | 'rendimiento' | 'rendimientoActual'> }) {
  // Se suma en céntimos para no arrastrar error de coma flotante.
  const total = (campo: 'ingresos' | 'egresos' | 'utilidad') =>
    reporte.detalle.reduce((suma, f) => suma + Math.round(f[campo] * 100), 0) / 100;
  const ingresos = total('ingresos');
  const derecha = 'text-right tabular-nums';

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h3 className="text-base font-semibold">Resumen por área</h3>
        <TablaDatos
          columnas={[
            'Área',
            { contenido: 'Ingresos', className: 'text-right' },
            { contenido: 'Egresos', className: 'text-right' },
            { contenido: 'Utilidad', className: 'text-right' },
          ]}
          filas={reporte.detalle.length}
          pie={
            <TableRow>
              <TableCell className="font-semibold">Total</TableCell>
              <TableCell className={`${derecha} font-semibold`}>{soles(ingresos)}</TableCell>
              <TableCell className={`${derecha} font-semibold`}>{soles(total('egresos'))}</TableCell>
              <TableCell className={`${derecha} font-semibold`}>{soles(total('utilidad'))}</TableCell>
            </TableRow>
          }
        >
          {reporte.detalle.map((f) => (
            <TableRow key={f.areaId ?? f.area}>
              <TableCell>{f.area}</TableCell>
              <TableCell className={derecha}>{soles(f.ingresos)}</TableCell>
              <TableCell className={derecha}>{soles(f.egresos)}</TableCell>
              <TableCell className={derecha}>{soles(f.utilidad)}</TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-base font-semibold">Ingresos y egresos por área</h3>
        {ingresos === 0 && total('egresos') === 0 ? (
          <p className="text-sm text-muted-foreground">No hay ingresos en el período del reporte.</p>
        ) : (
          <ChartContainer config={SERIES} className="aspect-auto h-64 w-full" role="img" aria-label="Gráfico de barras de ingresos y egresos por área; los valores están en la tabla Resumen por área.">
            <BarChart data={reporte.detalle} margin={{ top: 8, right: 8, left: 8, bottom: 0 }} barGap={2}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="area" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} width={72} tickFormatter={(v: number) => `S/ ${v.toLocaleString('es-PE')}`} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="ingresos" fill="var(--color-ingresos)" radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false} />
              <Bar dataKey="egresos" fill="var(--color-egresos)" radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false} />
            </BarChart>
          </ChartContainer>
        )}
      </section>

      {reporte.rendimiento && (
        <section className="flex flex-col gap-3">
          <h3 className="text-base font-semibold">Rendimiento por mecánico</h3>
          {reporte.rendimientoActual && (
            <p className="text-sm text-muted-foreground">
              Este reporte no guardó el rendimiento: se muestra con los datos actuales.
            </p>
          )}
          <TablaMecanicos filas={reporte.rendimiento} />
        </section>
      )}
    </div>
  );
}
