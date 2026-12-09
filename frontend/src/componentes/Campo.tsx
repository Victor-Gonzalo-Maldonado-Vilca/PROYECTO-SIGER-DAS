import * as React from 'react';
import { Label } from '@/componentes/ui/label';
import { cn } from '@/lib/utils';

interface CampoProps {
  id: string;
  etiqueta: string;
  ayuda?: string;
  error?: string;
  requerido?: boolean;
  className?: string;
  // Un solo control (Input, Textarea, SelectTrigger…): recibe id, aria-invalid y aria-describedby.
  children: React.ReactElement<Record<string, unknown>>;
}

// Etiqueta + control + ayuda o error (DESIGN.md §7); el error reemplaza a la ayuda.
export function Campo({ id, etiqueta, ayuda, error, requerido, className, children }: CampoProps) {
  const idDescripcion = error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined;
  const control = React.cloneElement(children, {
    id,
    required: requerido || undefined,
    'aria-invalid': error ? true : children.props['aria-invalid'],
    'aria-describedby': idDescripcion,
  });

  return (
    <div data-slot="campo" data-invalid={error ? true : undefined} className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={id}>
        {etiqueta}
        {requerido && (
          <span aria-hidden="true" className="text-muted-foreground">
            *
          </span>
        )}
      </Label>
      {control}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-destructive-text">
          {error}
        </p>
      ) : (
        ayuda && (
          <p id={`${id}-ayuda`} className="text-xs text-muted-foreground">
            {ayuda}
          </p>
        )
      )}
    </div>
  );
}
