import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface EncabezadoPaginaProps {
  icono: LucideIcon;
  titulo: string;
  descripcion?: ReactNode;
  acciones?: ReactNode;
  className?: string;
}

// Ícono de 20px en recuadro --muted de 40px, título text-2xl y descripción gris (DESIGN.md §8).
export function EncabezadoPagina({ icono: Icono, titulo, descripcion, acciones, className }: EncabezadoPaginaProps) {
  return (
    <header data-slot="encabezado-pagina" className={cn('flex flex-wrap items-start justify-between gap-x-6 gap-y-4', className)}>
      <div className="flex min-w-0 items-start gap-3">
        <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-muted text-foreground">
          <Icono className="size-5" strokeWidth={1.75} />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-xl font-semibold sm:text-2xl">{titulo}</h1>
          {descripcion && <p className="text-sm text-pretty text-muted-foreground">{descripcion}</p>}
        </div>
      </div>
      {acciones && <div className="flex flex-wrap items-center gap-2">{acciones}</div>}
    </header>
  );
}
