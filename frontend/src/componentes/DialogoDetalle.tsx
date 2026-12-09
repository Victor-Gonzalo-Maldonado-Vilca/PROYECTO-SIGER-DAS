import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Dialogo } from '@/componentes/Dialogo';
import { Button } from '@/componentes/ui/button';
import { cn } from '@/lib/utils';

export interface CampoDetalle {
  etiqueta: string;
  valor: ReactNode;
  // Textos largos (dirección, descripción) ocupan las dos columnas.
  completo?: boolean;
}

export interface SeccionDetalle {
  titulo?: string;
  campos: CampoDetalle[];
}

interface DialogoDetalleProps {
  icono: LucideIcon;
  titulo: ReactNode;
  subtitulo?: ReactNode;
  estado?: ReactNode;
  secciones?: SeccionDetalle[];
  // Acciones además de Cerrar (Editar, Imprimir…).
  acciones?: ReactNode;
  ancho?: 'normal' | 'amplio' | 'extra';
  alCerrar: () => void;
  // Contenido extra bajo las secciones, como una tabla de movimientos.
  children?: ReactNode;
}

const vacio = (valor: ReactNode) => valor === null || valor === undefined || valor === '';

// Detalle de solo lectura (S17): encabezado con ícono, título y estado; secciones en rejilla de dos columnas.
export function DialogoDetalle({ icono, titulo, subtitulo, estado, secciones = [], acciones, ancho = 'amplio', alCerrar, children }: DialogoDetalleProps) {
  return (
    <Dialogo
      icono={icono}
      titulo={titulo}
      descripcion={subtitulo}
      extraTitulo={estado}
      ancho={ancho}
      alCerrar={alCerrar}
      pie={
        <>
          <Button variant="secondary" onClick={alCerrar}>
            Cerrar
          </Button>
          {acciones}
        </>
      }
    >
      {secciones.map((seccion, i) => (
        <section key={seccion.titulo ?? i} className={cn('flex flex-col gap-3', i > 0 && 'border-t pt-4')}>
          {seccion.titulo && <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{seccion.titulo}</h3>}
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {seccion.campos.map((campo) => (
              <div key={campo.etiqueta} className={cn('flex min-w-0 flex-col gap-0.5', campo.completo && 'sm:col-span-2')}>
                <dt className="text-xs text-muted-foreground">{campo.etiqueta}</dt>
                <dd className={cn('text-sm break-words', vacio(campo.valor) && 'text-muted-foreground')}>{vacio(campo.valor) ? '—' : campo.valor}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      {children}
    </Dialogo>
  );
}
