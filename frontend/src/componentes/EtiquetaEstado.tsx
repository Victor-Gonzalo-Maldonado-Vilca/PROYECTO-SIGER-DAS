import { cva } from 'class-variance-authority';
import * as React from 'react';
import { Badge } from '@/componentes/ui/badge';
import { cn } from '@/lib/utils';

export type Tono = 'gris' | 'cafe' | 'naranja' | 'amarillo' | 'verde' | 'azul' | 'morado' | 'rosa' | 'rojo';

// Fondo pastel y texto del mismo tono (DESIGN.md §2); el estado del dominio elige el tono (§8).
const tonos = cva('', {
  variants: {
    tono: {
      gris: 'bg-tono-gris text-tono-gris-texto',
      cafe: 'bg-tono-cafe text-tono-cafe-texto',
      naranja: 'bg-tono-naranja text-tono-naranja-texto',
      amarillo: 'bg-tono-amarillo text-tono-amarillo-texto',
      verde: 'bg-tono-verde text-tono-verde-texto',
      azul: 'bg-tono-azul text-tono-azul-texto',
      morado: 'bg-tono-morado text-tono-morado-texto',
      rosa: 'bg-tono-rosa text-tono-rosa-texto',
      rojo: 'bg-tono-rojo text-tono-rojo-texto',
    },
  },
});

interface EtiquetaEstadoProps extends React.ComponentProps<'span'> {
  tono: Tono;
  // Punto delante del texto, como en las columnas de estado de Notion.
  punto?: boolean;
}

export function EtiquetaEstado({ tono, punto, className, children, ...props }: EtiquetaEstadoProps) {
  return (
    <Badge data-slot="etiqueta-estado" data-tono={tono} className={cn(tonos({ tono }), className)} {...props}>
      {punto && <span aria-hidden="true" className="size-1.5 rounded-full bg-current opacity-70" />}
      {children}
    </Badge>
  );
}
