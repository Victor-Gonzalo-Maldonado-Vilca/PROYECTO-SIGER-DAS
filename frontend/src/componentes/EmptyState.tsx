import { ListFilter, type LucideIcon } from 'lucide-react';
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

// Pantallas de consulta: antes de consultar se explica qué hacer, en lugar de dejar el espacio en blanco.
export function ConsultaPendiente({ boton }: { boton: string }) {
  return (
    <div data-slot="consulta-pendiente" className="rounded-lg border border-dashed bg-card">
      <EmptyState Icono={ListFilter} titulo="Sin resultados todavía" descripcion={`Elija los filtros y pulse «${boton}».`} />
    </div>
  );
}
