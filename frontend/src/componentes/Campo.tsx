import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

// S9: rejilla común de formularios, en múltiplos de 4 px.
export const REJILLA = 'grid items-start gap-field sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

interface Props {
  etiqueta: ReactNode;
  ayuda?: ReactNode;
  className?: string;
  children: ReactNode;
}

// La etiqueta envuelve al control: queda asociada sin necesidad de id.
export function Campo({ etiqueta, ayuda, className, children }: Props) {
  return (
    <label data-slot="campo" className={cn('flex min-w-0 flex-col gap-1.5 text-sm font-medium [&_[data-slot=native-select-wrapper]]:w-full', className)}>
      <span>{etiqueta}</span>
      {children}
      {ayuda && <span className="text-xs font-normal text-muted-foreground">{ayuda}</span>}
    </label>
  );
}
