import type { ReactNode } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/componentes/ui/sheet';
import { cn } from '@/lib/utils';

interface PanelLateralProps {
  titulo: ReactNode;
  descripcion?: ReactNode;
  alCerrar: () => void;
  abierto?: boolean;
  pie?: ReactNode;
  className?: string;
  children?: ReactNode;
}

// Panel lateral derecho para detalles y formularios largos (kardex, fichas), 440px en escritorio.
export function PanelLateral({ titulo, descripcion, alCerrar, abierto = true, pie, className, children }: PanelLateralProps) {
  return (
    <Sheet open={abierto} onOpenChange={(v) => !v && alCerrar()}>
      <SheetContent className={cn('sm:max-w-[440px]', className)}>
        <SheetHeader>
          <SheetTitle>{titulo}</SheetTitle>
          {descripcion ? <SheetDescription>{descripcion}</SheetDescription> : <SheetDescription className="sr-only">{titulo}</SheetDescription>}
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-4 p-6">{children}</div>
        {pie && <SheetFooter>{pie}</SheetFooter>}
      </SheetContent>
    </Sheet>
  );
}
