import { Bar, BarChart, LabelList, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/componentes/ui/chart';

// Ranking de una sola serie en barras horizontales (S20): sin leyenda y con el valor al final de cada barra.

interface GraficoRankingProps {
  titulo: string;
  // Nombre de la medida para el tooltip ("Unidades", "Cantidad").
  medida: string;
  datos: Array<{ nombre: string; valor: number }>;
}

export function GraficoRanking({ titulo, medida, datos }: GraficoRankingProps) {
  const config = { valor: { label: medida, color: 'var(--chart-1)' } } satisfies ChartConfig;
  // 40px por fila, como las filas de tabla (DESIGN.md §4).
  const alto = Math.max(120, datos.length * 40 + 16);

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-base font-semibold">{titulo}</h3>
      <ChartContainer
        config={config}
        className="aspect-auto w-full"
        style={{ height: alto }}
        role="img"
        aria-label={`${titulo}: ${datos.map((d) => `${d.nombre} ${d.valor}`).join(', ')}`}
      >
        <BarChart data={datos} layout="vertical" margin={{ top: 0, right: 40, left: 0, bottom: 0 }}>
          <YAxis dataKey="nombre" type="category" tickLine={false} axisLine={false} width={160} tickMargin={8} />
          <XAxis dataKey="valor" type="number" hide />
          <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel={false} />} />
          <Bar dataKey="valor" fill="var(--color-valor)" radius={[0, 4, 4, 0]} barSize={20} isAnimationActive={false}>
            <LabelList dataKey="valor" position="right" offset={8} fill="var(--foreground)" className="text-xs tabular-nums" />
          </Bar>
        </BarChart>
      </ChartContainer>
    </section>
  );
}
