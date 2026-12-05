import type { ReactNode } from 'react';
import { AppBrand } from '@/componentes/AppBrand';
import { cn } from '@/lib/utils';

interface Emisor {
  nombre: string;
  ruc?: string;
  direccion?: string;
}

interface Linea {
  etiqueta: string;
  valor: ReactNode;
  destacado?: boolean;
}

interface Props {
  tipo: string;
  numero?: string;
  // Solo los datos fiscales que ya entrega la API; si faltan, no se inventan.
  emisor?: Emisor;
  datos?: Linea[];
  totales?: Linea[];
  pie?: ReactNode;
  className?: string;
  children?: ReactNode;
}

// D17: documento A4 común (comprobantes y reportes): marca, recuadro de tipo y número, filetes finos.
export function DocumentoImprimible({ tipo, numero, emisor, datos = [], totales = [], pie, className, children }: Props) {
  const nombre = [tipo, numero].filter(Boolean).join(' ');
  return (
    <article data-slot="documento" aria-label={nombre} className={cn('flex flex-col gap-6 bg-card text-sm text-foreground', className)}>
      <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
        <div className="flex flex-col gap-2">
          <div className="text-primary">
            <AppBrand />
          </div>
          {emisor && (
            <div className="flex flex-col text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{emisor.nombre}</span>
              {emisor.ruc && <span>RUC {emisor.ruc}</span>}
              {emisor.direccion && <span>{emisor.direccion}</span>}
            </div>
          )}
        </div>
        <div className="flex min-w-48 flex-col items-center gap-1 rounded-md border px-5 py-3 text-center">
          <span className="text-aux font-medium">{tipo}</span>
          {numero && <span className="font-mono text-base font-semibold tracking-tight">{numero}</span>}
        </div>
      </header>
      {datos.length > 0 && (
        <dl className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
          {datos.map(({ etiqueta, valor }) => (
            <div key={etiqueta} className="flex flex-col gap-0.5">
              <dt className="text-xs text-muted-foreground">{etiqueta}</dt>
              <dd>{valor}</dd>
            </div>
          ))}
        </dl>
      )}
      {children && <div data-slot="documento-cuerpo">{children}</div>}
      {totales.length > 0 && (
        <dl className="ml-auto flex w-full max-w-xs flex-col">
          {totales.map(({ etiqueta, valor, destacado }) => (
            <div
              key={etiqueta}
              data-destacado={destacado ? 'true' : undefined}
              className={cn('flex justify-between gap-4 py-1 tabular-nums', destacado && 'mt-1 border-t pt-2 text-base font-semibold')}
            >
              <dt className={cn(!destacado && 'text-muted-foreground')}>{etiqueta}</dt>
              <dd>{valor}</dd>
            </div>
          ))}
        </dl>
      )}
      {pie && <footer className="border-t pt-3 text-xs text-muted-foreground">{pie}</footer>}
    </article>
  );
}
