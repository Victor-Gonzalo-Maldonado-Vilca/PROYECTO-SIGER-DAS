import { useRef, type ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/componentes/ui/dialog';
import { cn } from '@/lib/utils';

interface Props {
  titulo: ReactNode;
  descripcion?: ReactNode;
  alCerrar: () => void;
  ocupado?: boolean;
  amplio?: boolean;
  // Los modales de solo lectura sí se cierran al pulsar fuera.
  soloLectura?: boolean;
  className?: string;
  children: ReactNode;
}

// S13/S16: foco atrapado; clic fuera no cierra, para no perder el formulario.
export function Modal({ titulo, descripcion, alCerrar, ocupado = false, amplio = false, soloLectura = false, className, children }: Props) {
  // Se abre sin Trigger de Radix: hay que recordar quién tenía el foco.
  const abridor = useRef<HTMLElement | null>(null);
  return (
    <Dialog open onOpenChange={(abrir) => { if (!abrir && !ocupado) alCerrar(); }}>
      <DialogContent
        showCloseButton={false}
        onInteractOutside={(e) => { if (!soloLectura) e.preventDefault(); }}
        onOpenAutoFocus={() => { abridor.current = document.activeElement as HTMLElement | null; }}
        onCloseAutoFocus={(e) => { e.preventDefault(); abridor.current?.focus(); }}
        {...(descripcion ? {} : { 'aria-describedby': undefined })}
        className={cn(
          'flex max-h-9/10 flex-col overflow-y-auto overscroll-contain bg-card',
          amplio && 'sm:max-w-4xl',
          'print:static print:max-h-none print:max-w-none print:translate-none print:overflow-visible print:border-0 print:p-0 print:shadow-none',
          className,
        )}
      >
        <DialogTitle>{titulo}</DialogTitle>
        {descripcion && <DialogDescription>{descripcion}</DialogDescription>}
        {children}
      </DialogContent>
    </Dialog>
  );
}
