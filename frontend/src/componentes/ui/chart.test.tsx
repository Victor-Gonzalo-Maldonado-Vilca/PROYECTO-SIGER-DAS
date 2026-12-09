import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ChartContainer, ChartTooltipContent, type ChartConfig } from '@/componentes/ui/chart';

// jsdom no mide tamaños: ResponsiveContainer pinta sus hijos sin medir.
vi.mock('recharts', async (original) => ({
  ...(await original<typeof import('recharts')>()),
  ResponsiveContainer: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

const config = {
  ingresos: { label: 'Ingresos', color: 'var(--chart-1)' },
  gastos: { label: 'Gastos', color: 'var(--chart-2)' },
} satisfies ChartConfig;

describe('Chart', () => {
  it('declara el color de cada serie como variable CSS del contenedor', () => {
    const { container } = render(
      <ChartContainer config={config}>
        <div />
      </ChartContainer>,
    );
    const css = container.querySelector('style')?.innerHTML ?? '';
    expect(css).toContain('--color-ingresos: var(--chart-1);');
    expect(css).toContain('--color-gastos: var(--chart-2);');
    expect(css).toContain('.dark [data-chart=');
  });

  it('el tooltip muestra la etiqueta de la serie y el valor con formato peruano', () => {
    render(
      <ChartContainer config={config}>
        <ChartTooltipContent
          active
          label="Enero"
          payload={[{ dataKey: 'ingresos', name: 'ingresos', value: 12500.5, color: 'red', payload: {}, graphicalItemId: 'barra-ingresos' }]}
        />
      </ChartContainer>,
    );
    expect(screen.getByText('Ingresos').textContent).toBe('Ingresos');
    expect(screen.getByText('12,500.5').textContent).toBe('12,500.5');
  });
});
