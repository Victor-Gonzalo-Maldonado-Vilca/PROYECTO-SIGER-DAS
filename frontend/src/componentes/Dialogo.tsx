import type { ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/componentes/ui/dialog';
import { cn } from '@/lib/utils';

interface DialogoProps {
  titulo: ReactNode;
  descripcion?: ReactNode;
  alCerrar: () => void;
  // Las pantallas suelen montar el modal solo cuando está abierto; por eso abre por defecto.
  abierto?: boolean;
  pie?: ReactNode;
  ancho?: 'normal' | 'amplio' | 'extra';
  className?: string;
  children?: ReactNode;
}

const ANCHOS = { normal: 'sm:max-w-lg', amplio: 'sm:max-w-2xl', extra: 'sm:max-w-4xl' } as const;

// Modal para registros cortos (DESIGN.md §8): título obligatorio, contenido y pie de acciones.
export function Dialogo({ titulo, descripcion, alCerrar, abierto = true, pie, ancho = 'normal', className, children }: DialogoProps) {
  return (
    <Dialog open={abierto} onOpenChange={(v) => !v && alCerrar()}>
      <DialogContent className={cn(ANCHOS[ancho], className)}>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          {descripcion ? <DialogDescription>{descripcion}</DialogDescription> : <DialogDescription className="sr-only">{titulo}</DialogDescription>}
        </DialogHeader>
        {children}
        {pie && <DialogFooter>{pie}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}
