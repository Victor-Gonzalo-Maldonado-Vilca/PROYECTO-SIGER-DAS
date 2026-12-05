import { useRef, type FormEvent, type ReactNode } from 'react';
import { Button } from '@/componentes/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/componentes/ui/sheet';
import { cn } from '@/lib/utils';

const ANCHOS = { md: 'sm:max-w-md', lg: 'sm:max-w-xl', xl: 'sm:max-w-3xl', '2xl': 'sm:max-w-4xl' } as const;

interface Base {
  abierto: boolean;
  titulo: ReactNode;
  descripcion?: ReactNode;
  alCerrar: () => void;
  ancho?: keyof typeof ANCHOS;
  children: ReactNode;
}

interface Marco extends Base {
  ocupado?: boolean;
  soloLectura: boolean;
  pie?: ReactNode;
  envoltorio?: (contenido: ReactNode) => ReactNode;
}

// D11/D18: panel lateral derecho; entra en 240 ms con curva de cajón y sale en 200 ms.
function PanelLateral({ abierto, titulo, descripcion, alCerrar, ancho = 'lg', ocupado = false, soloLectura, pie, envoltorio, children }: Marco) {
  // Se abre sin Trigger de Radix: hay que recordar quién tenía el foco.
  const abridor = useRef<HTMLElement | null>(null);
  const cuerpo = (
    <>
      <div data-slot="side-panel-body" className="flex min-h-0 flex-1 flex-col gap-section overflow-y-auto overscroll-contain px-6 py-5">
        {children}
      </div>
      {pie && <SheetFooter className="flex-row justify-end gap-2 border-t bg-card px-6 py-3">{pie}</SheetFooter>}
    </>
  );
  return (
    <Sheet open={abierto} onOpenChange={(abrir) => { if (!abrir && !ocupado) alCerrar(); }}>
      <SheetContent
        side="right"
        onInteractOutside={(e) => { if (!soloLectura) e.preventDefault(); }}
        onOpenAutoFocus={() => { abridor.current = document.activeElement as HTMLElement | null; }}
        onCloseAutoFocus={(e) => { e.preventDefault(); abridor.current?.focus(); }}
        {...(descripcion ? {} : { 'aria-describedby': undefined })}
        className={cn('w-full gap-0 bg-card p-0 ease-drawer data-[state=closed]:ease-out', ANCHOS[ancho])}
      >
        <SheetHeader className="gap-1 border-b px-6 py-4 pr-12">
          <SheetTitle className="text-lg text-balance">{titulo}</SheetTitle>
          {descripcion && <SheetDescription className="text-pretty">{descripcion}</SheetDescription>}
        </SheetHeader>
        {envoltorio ? envoltorio(cuerpo) : cuerpo}
      </SheetContent>
    </Sheet>
  );
}

interface FormProps extends Base {
  alEnviar: (e: FormEvent<HTMLFormElement>) => void;
  etiquetaEnviar: string;
  etiquetaOcupado?: string;
  ocupado?: boolean;
  enviarDeshabilitado?: boolean;
  // Acción secundaria opcional a la izquierda del pie (p. ej. «Limpiar»).
  extra?: ReactNode;
}

// D11: crear y editar sin salir de la lista; clic fuera no cierra, para no perder lo escrito.
export function FormSheet({ alEnviar, etiquetaEnviar, etiquetaOcupado = 'Guardando…', ocupado = false, enviarDeshabilitado = false, extra, ...base }: FormProps) {
  return (
    <PanelLateral
      {...base}
      ocupado={ocupado}
      soloLectura={false}
      envoltorio={(contenido) => (
        <form
          noValidate
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            if (!ocupado) alEnviar(e);
          }}
        >
          {contenido}
        </form>
      )}
      pie={
        <>
          {extra && <div className="mr-auto">{extra}</div>}
          <Button type="button" variant="outline" onClick={base.alCerrar} disabled={ocupado}>
            Cancelar
          </Button>
          <Button type="submit" disabled={ocupado || enviarDeshabilitado}>
            {ocupado ? etiquetaOcupado : etiquetaEnviar}
          </Button>
        </>
      }
    />
  );
}

// D11: ver detalle en el mismo panel, en solo lectura; sí se cierra al pulsar fuera.
export function DetailSheet({ acciones, ...base }: Base & { acciones?: ReactNode }) {
  return <PanelLateral {...base} soloLectura pie={acciones} />;
}

export interface Dato {
  etiqueta: string;
  valor: ReactNode;
}

// Pares etiqueta/valor del detalle, alineados en dos columnas desde sm.
export function DetailList({ datos, className }: { datos: Dato[]; className?: string }) {
  return (
    <dl data-slot="detail-list" className={cn('flex flex-col', className)}>
      {datos.map(({ etiqueta, valor }) => (
        <div key={etiqueta} className="grid gap-1 border-b py-2.5 last:border-b-0 sm:grid-cols-3 sm:gap-4">
          <dt className="text-aux text-muted-foreground">{etiqueta}</dt>
          <dd className="text-sm break-words sm:col-span-2">{valor ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}
