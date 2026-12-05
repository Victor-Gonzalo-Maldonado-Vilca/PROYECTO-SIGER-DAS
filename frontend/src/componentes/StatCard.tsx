import type { ReactNode } from 'react';
import { Card, CardContent } from '@/componentes/ui/card';

export function StatCard({ etiqueta, valor, detalle }: { etiqueta: string; valor: ReactNode; detalle?: ReactNode }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-1">
        <span className="text-aux text-muted-foreground">{etiqueta}</span>
        <span className="text-2xl font-semibold tabular-nums">{valor}</span>
        {detalle && <span className="text-xs text-muted-foreground">{detalle}</span>}
      </CardContent>
    </Card>
  );
}
