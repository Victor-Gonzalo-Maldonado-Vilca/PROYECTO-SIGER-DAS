import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

// D19: cifras en una fila con separadores, no tarjetas sueltas de número grande y etiqueta pequeña.
export function StatGroup({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      data-slot="stat-group"
      className={cn('grid divide-y rounded-lg border bg-card sm:grid-flow-col sm:auto-cols-fr sm:divide-x sm:divide-y-0', className)}
    >
      {children}
    </div>
  );
}

export function StatCard({ etiqueta, valor, detalle }: { etiqueta: string; valor: ReactNode; detalle?: ReactNode }) {
  return (
    <div data-slot="stat" className="flex min-w-0 flex-col gap-1 px-4 py-3">
      <span className="text-aux text-muted-foreground">{etiqueta}</span>
      <span className="text-xl font-semibold tabular-nums">{valor}</span>
      {detalle && <span className="text-xs text-muted-foreground">{detalle}</span>}
    </div>
  );
}
