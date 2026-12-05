import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface Props {
  titulo: ReactNode;
  descripcion?: ReactNode;
  Icono?: LucideIcon;
  accion?: ReactNode;
}

export function EmptyState({ titulo, descripcion, Icono, accion }: Props) {
  return (
    <div data-slot="empty-state" className="flex flex-col items-center gap-2 px-4 py-8 text-center">
      {Icono && <Icono aria-hidden="true" className="size-6 text-muted-foreground" />}
      <span className="text-sm font-medium">{titulo}</span>
      {descripcion && <span className="text-aux text-muted-foreground">{descripcion}</span>}
      {accion}
    </div>
  );
}
