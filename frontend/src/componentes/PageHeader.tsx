import type { ReactNode } from 'react';

// S11: título, descripción solo si aporta y acciones de la página.
export function PageHeader({ titulo, descripcion, acciones }: { titulo: string; descripcion?: ReactNode; acciones?: ReactNode }) {
  return (
    <header data-slot="page-header" className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 data-slot="page-title" className="text-2xl font-semibold text-balance">{titulo}</h1>
        {descripcion && <p data-slot="page-description" className="text-sm text-pretty text-muted-foreground">{descripcion}</p>}
      </div>
      {acciones && <div className="flex flex-wrap items-center gap-2">{acciones}</div>}
    </header>
  );
}
