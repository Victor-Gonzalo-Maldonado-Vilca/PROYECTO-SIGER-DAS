import type { ReactNode } from 'react';
import { Badge } from '@/componentes/ui/badge';
import { cn } from '@/lib/utils';

type Tono = 'success' | 'warning' | 'danger' | 'information' | 'neutral';

// Códigos de estado que devuelve la API; los no listados usan tono neutro.
const TONOS: Record<string, Tono> = {
  ACTIVO: 'success', ACTIVA: 'success', APROBADA: 'success', COMPROBANTE_EMITIDO: 'success', EMITIDO: 'success',
  ENTRADA: 'success', ENTREGADO: 'success', FINALIZADO: 'success', VERDE: 'success',
  AMBAR: 'warning', PENDIENTE: 'warning', RECEPCIONADO: 'warning',
  INACTIVA: 'danger', RECHAZADA: 'danger', RECHAZADO: 'danger', ROJO: 'danger', SOLO_GERENTE: 'danger',
  CON_CLIENTE: 'information', EN_PROCESO: 'information', LISTO: 'information', SALIDA: 'information',
};

export function StatusBadge({ estado, children, className }: { estado: string; children?: ReactNode; className?: string }) {
  return (
    <Badge variant={TONOS[estado] ?? 'neutral'} className={cn('gap-1.5', estado === 'CANCELADO' && 'line-through', className)}>
      {/* D13: punto de color; el texto sigue diciendo el estado. */}
      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current opacity-80" />
      {children ?? estado.replace(/_/g, ' ')}
    </Badge>
  );
}
