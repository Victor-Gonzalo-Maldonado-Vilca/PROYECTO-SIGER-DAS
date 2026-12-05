import type { LucideIcon } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/componentes/ui/tabs';
import { useInterfaz } from '@/estado/interfaz';
import { cn } from '@/lib/utils';

export interface Pestana {
  valor: string;
  etiqueta: string;
  Icono?: LucideIcon;
  // Solo cuando la API ya entrega el total; no se pide nada extra para mostrarlo.
  contador?: number;
}

interface Props {
  etiqueta: string;
  pestanas: Pestana[];
  valor: string;
  alCambiar: (valor: string) => void;
  children: ReactNode;
  className?: string;
}

// D14: pestañas subrayadas bajo el título; la activa también aparece en el breadcrumb.
export function PageTabs({ etiqueta, pestanas, valor, alCambiar, children, className }: Props) {
  const botones = useRef(new Map<string, HTMLButtonElement>());
  const [marca, setMarca] = useState<{ x: number; ancho: number } | null>(null);
  const [lista, setLista] = useState(false);
  const fijarPestana = useInterfaz((s) => s.fijarPestana);
  const activa = pestanas.find((p) => p.valor === valor)?.etiqueta ?? null;

  useEffect(() => {
    fijarPestana(activa);
    return () => fijarPestana(null);
  }, [activa, fijarPestana]);

  // D18: el indicador se desliza con transform; se mide de nuevo si cambia el ancho (fuente cargada).
  useLayoutEffect(() => {
    const medir = () => {
      const boton = botones.current.get(valor);
      if (boton) setMarca({ x: boton.offsetLeft, ancho: boton.offsetWidth });
    };
    medir();
    const raf = requestAnimationFrame(() => setLista(true));
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir);
    botones.current.forEach((b) => observador?.observe(b));
    return () => {
      cancelAnimationFrame(raf);
      observador?.disconnect();
    };
  }, [valor, pestanas]);

  return (
    <Tabs value={valor} onValueChange={alCambiar} className={cn('gap-0', className)}>
      <TabsList
        variant="line"
        aria-label={etiqueta}
        className="relative h-auto w-full justify-start gap-6 overflow-x-auto overflow-y-hidden overscroll-x-contain border-b p-0 [scrollbar-width:none]"
      >
        {pestanas.map(({ valor: v, etiqueta: texto, Icono, contador }) => (
          <TabsTrigger
            key={v}
            value={v}
            ref={(nodo) => {
              if (nodo) botones.current.set(v, nodo);
              else botones.current.delete(v);
            }}
            className="group/pestana h-10 flex-none rounded-none px-0.5 text-muted-foreground after:hidden hover:text-foreground data-[state=active]:text-foreground"
          >
            {Icono && <Icono aria-hidden="true" />}
            {texto}
            {contador !== undefined && (
              <span className="rounded-sm bg-muted px-1.5 text-xs font-medium tabular-nums text-muted-foreground group-data-[state=active]/pestana:bg-secondary group-data-[state=active]/pestana:text-secondary-foreground">
                {contador}
              </span>
            )}
          </TabsTrigger>
        ))}
        <span
          data-slot="page-tabs-indicator"
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute bottom-0 left-0 h-0.5 w-px origin-left bg-primary',
            lista && 'transition-transform duration-base ease-out',
            !marca && 'opacity-0',
          )}
          style={marca ? { transform: `translateX(${marca.x}px) scaleX(${marca.ancho})` } : undefined}
        />
      </TabsList>
      <TabsContent value={valor} className="pt-section">
        {children}
      </TabsContent>
    </Tabs>
  );
}
