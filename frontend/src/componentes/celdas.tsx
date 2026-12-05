import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

// D13/D15: identificadores (N.° de venta, placa, RUC, códigos) en monoespaciada y peso medio.
export function Codigo({ children, className }: { children: ReactNode; className?: string }) {
  return <span data-slot="codigo" className={cn('font-mono text-aux font-medium tracking-tight', className)}>{children}</span>;
}

// D13: dato principal y, debajo, el secundario (cliente y su documento, producto y su código).
export function DosLineas({ principal, secundario, className }: { principal: ReactNode; secundario?: ReactNode; className?: string }) {
  return (
    <span data-slot="dos-lineas" className={cn('flex min-w-0 flex-col', className)}>
      <span className="truncate">{principal}</span>
      {secundario && <span className="truncate text-xs text-muted-foreground">{secundario}</span>}
    </span>
  );
}
