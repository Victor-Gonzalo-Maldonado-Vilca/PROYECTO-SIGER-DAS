import type { LucideIcon } from 'lucide-react';
import type { FormEvent, ReactNode, RefObject } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/componentes/ui/dialog';
import { cn } from '@/lib/utils';

interface DialogoProps {
  titulo: ReactNode;
  descripcion?: ReactNode;
  icono?: LucideIcon;
  // Contenido junto al título, por ejemplo la etiqueta de estado del registro.
  extraTitulo?: ReactNode;
  alCerrar: () => void;
  // Las pantallas suelen montar el modal solo cuando está abierto; por eso abre por defecto.
  abierto?: boolean;
  pie?: ReactNode;
  ancho?: 'normal' | 'amplio' | 'extra';
  // Con alEnviar, cuerpo y pie forman un solo <form>: Enter envía y el botón submit no necesita form=.
  alEnviar?: () => void;
  rol?: 'dialog' | 'alertdialog';
  enfoqueInicial?: RefObject<HTMLElement | null>;
  className?: string;
  children?: ReactNode;
}

const ANCHOS = { normal: 'sm:max-w-lg', amplio: 'sm:max-w-2xl', extra: 'sm:max-w-4xl' } as const;

// Modal estándar (DESIGN.md §8): encabezado y pie fijos, solo el cuerpo se desplaza.
export function Dialogo({
  titulo,
  descripcion,
  icono: Icono,
  extraTitulo,
  alCerrar,
  abierto = true,
  pie,
  ancho = 'normal',
  alEnviar,
  rol = 'dialog',
  enfoqueInicial,
  className,
  children,
}: DialogoProps) {
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    alEnviar?.();
  };

  const cuerpoYPie = (
    <>
      {children !== undefined && children !== null && children !== false && (
        <div data-slot="dialogo-cuerpo" className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pb-6 sm:px-6">
          {children}
        </div>
      )}
      {pie && <DialogFooter className="border-t bg-muted/40 px-4 py-4 sm:px-6">{pie}</DialogFooter>}
    </>
  );

  return (
    <Dialog open={abierto} onOpenChange={(v) => !v && alCerrar()}>
      <DialogContent
        role={rol}
        className={cn('gap-0 overflow-hidden p-0', ANCHOS[ancho], className)}
        onOpenAutoFocus={
          enfoqueInicial
            ? (e) => {
                e.preventDefault();
                enfoqueInicial.current?.focus();
              }
            : undefined
        }
      >
        <DialogHeader className="flex-row items-start gap-3 pt-6 pr-12 pb-4 pl-4 sm:pl-6">
          {Icono && (
            <span data-slot="dialogo-icono" aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
              <Icono className="size-[18px]" strokeWidth={1.75} />
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <DialogTitle className="text-pretty">{titulo}</DialogTitle>
              {extraTitulo}
            </div>
            {descripcion ? <DialogDescription>{descripcion}</DialogDescription> : <DialogDescription className="sr-only">{titulo}</DialogDescription>}
          </div>
        </DialogHeader>
        {alEnviar ? (
          <form noValidate onSubmit={enviar} className="flex min-h-0 flex-1 flex-col">
            {cuerpoYPie}
          </form>
        ) : (
          cuerpoYPie
        )}
      </DialogContent>
    </Dialog>
  );
}
