import type { LucideIcon } from 'lucide-react';
import * as React from 'react';
import { cn } from '@/lib/utils';

interface EstadoVacioProps {
  icono: LucideIcon;
  titulo: string;
  descripcion?: string;
  // Acción que resuelve el vacío ("Registrar ingreso", "Limpiar filtros").
  accion?: React.ReactNode;
  className?: string;
}

export function EstadoVacio({ icono: Icono, titulo, descripcion, accion, className }: EstadoVacioProps) {
  return (
    <div data-slot="estado-vacio" className={cn('flex flex-col items-center gap-3 px-6 py-12 text-center', className)}>
      <span className="flex size-10 items-center justify-center rounded-[10px] bg-muted text-muted-foreground">
        <Icono aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </span>
      <div className="flex max-w-[44ch] flex-col gap-1">
        <h3 className="text-base font-semibold text-foreground">{titulo}</h3>
        {descripcion && <p className="text-sm text-pretty text-muted-foreground">{descripcion}</p>}
      </div>
      {accion && <div className="mt-1 flex flex-wrap justify-center gap-2">{accion}</div>}
    </div>
  );
}
