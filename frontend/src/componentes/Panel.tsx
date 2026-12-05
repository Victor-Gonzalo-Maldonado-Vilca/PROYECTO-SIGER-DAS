import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

// S5: una sola superficie por bloque; nunca se anida otra dentro.
export const SUPERFICIE = 'flex flex-col gap-4 rounded-lg border bg-card p-4 sm:p-5';

export function TituloSeccion({ children, detalle, acciones }: { children: ReactNode; detalle?: ReactNode; acciones?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 data-slot="seccion-titulo" className="text-lg font-semibold">
        {children}
        {detalle && <span className="ml-2 text-aux font-normal text-muted-foreground">{detalle}</span>}
      </h2>
      {acciones}
    </div>
  );
}

export function Acciones({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex flex-wrap justify-end gap-2', className)}>{children}</div>;
}

export function Ficha({ filas }: { filas: ReadonlyArray<readonly [string, ReactNode]> }) {
  return (
    <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1.5 text-sm">
      {filas.map(([etiqueta, valor]) => (
        <div key={etiqueta} className="contents">
          <dt className="font-medium text-muted-foreground">{etiqueta}</dt>
          <dd className="wrap-anywhere">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}
