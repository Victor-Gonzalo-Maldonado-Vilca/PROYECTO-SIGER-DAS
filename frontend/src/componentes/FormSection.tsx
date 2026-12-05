import type { ReactNode } from 'react';
import { FieldDescription, FieldLegend, FieldSet } from '@/componentes/ui/field';
import { cn } from '@/lib/utils';

interface Props {
  titulo: string;
  descripcion?: ReactNode;
  children: ReactNode;
  className?: string;
}

// S13: agrupa campos relacionados sin envolverlos en tarjetas.
export function FormSection({ titulo, descripcion, children, className }: Props) {
  return (
    <FieldSet>
      <FieldLegend>{titulo}</FieldLegend>
      {descripcion && <FieldDescription>{descripcion}</FieldDescription>}
      <div className={cn('grid gap-field sm:grid-cols-2 lg:grid-cols-3', className)}>{children}</div>
    </FieldSet>
  );
}
