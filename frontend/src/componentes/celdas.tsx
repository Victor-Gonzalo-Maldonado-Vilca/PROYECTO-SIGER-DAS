import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

// D13/D15: identificadores (N.° de venta, placa, RUC, códigos) en monoespaciada y peso medio.
export function Codigo({ children, className }: { children: ReactNode; className?: string }) {
  return <span data-slot="codigo" className={cn('font-mono text-aux font-medium tracking-tight', className)}>{children}</span>;
}

// D13: dato principal y, debajo, el secundario (cliente y su documento, producto y su código).
export function DosLineas({ principal, secundario, className }: { principal: ReactNode; secundario?: ReactNode; className?: string }) {
  // D21: si se trunca, el texto completo queda en el título.
  const titulo = (n: ReactNode) => (typeof n === 'string' ? n : undefined);
  return (
    <span data-slot="dos-lineas" className={cn('flex min-w-0 flex-col', className)}>
      <span className="truncate" title={titulo(principal)}>{principal}</span>
      {secundario && <span className="truncate text-xs text-muted-foreground" title={titulo(secundario)}>{secundario}</span>}
    </span>
  );
}

const DIA = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
const HORA = new Intl.DateTimeFormat('es-PE', { hour: 'numeric', minute: '2-digit' });

// D21: fecha corta y la hora debajo, atenuada; los segundos no aportan en un listado.
export function FechaHora({ iso }: { iso: string }) {
  const fecha = new Date(iso);
  return <DosLineas principal={DIA.format(fecha)} secundario={HORA.format(fecha)} className="tabular-nums" />;
}
