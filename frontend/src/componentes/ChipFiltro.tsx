import { CheckIcon, PlusCircleIcon } from 'lucide-react';
import { useId } from 'react';
import { Button } from '@/componentes/ui/button';
import { Checkbox } from '@/componentes/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/componentes/ui/popover';
import { Separator } from '@/componentes/ui/separator';
import { cn } from '@/lib/utils';

export interface OpcionFiltro {
  valor: string;
  etiqueta: string;
  conteo?: number;
}

interface ChipFiltroProps {
  etiqueta: string;
  opciones: OpcionFiltro[];
  seleccion: string[];
  alCambiar: (seleccion: string[]) => void;
}

// Chip punteado que se vuelve sólido al filtrar, como en Docs/diseno/inventario.html.
export function ChipFiltro({ etiqueta, opciones, seleccion, alCambiar }: ChipFiltroProps) {
  const base = useId();
  const activo = seleccion.length > 0;
  const resumen =
    seleccion.length === 1 ? opciones.find((opcion) => opcion.valor === seleccion[0])?.etiqueta : `${seleccion.length} elegidos`;

  const alternar = (valor: string, marcado: boolean) =>
    alCambiar(marcado ? [...seleccion, valor] : seleccion.filter((elegido) => elegido !== valor));

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="chip-filtro"
          data-activo={activo || undefined}
          className={cn(
            'inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-sm border border-dashed border-input px-2.5 text-xs font-medium whitespace-nowrap text-muted-foreground outline-none transition-[background-color,color] duration-[120ms] ease-out select-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring active:scale-[0.98] [&_svg]:size-3.5',
            activo && 'border-solid border-transparent bg-tono-azul text-tono-azul-texto hover:bg-tono-azul hover:text-tono-azul-texto',
          )}
        >
          {activo ? <CheckIcon aria-hidden="true" /> : <PlusCircleIcon aria-hidden="true" />}
          {activo ? `${etiqueta}: ${resumen}` : etiqueta}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-56" aria-label={`Filtrar por ${etiqueta.toLowerCase()}`}>
        <ul className="flex flex-col">
          {opciones.map((opcion) => {
            const id = `${base}-${opcion.valor}`;
            return (
              <li key={opcion.valor}>
                <label
                  htmlFor={id}
                  className="flex h-8 cursor-pointer items-center gap-2 rounded-sm px-2 text-sm select-none hover:bg-accent"
                >
                  <Checkbox
                    id={id}
                    checked={seleccion.includes(opcion.valor)}
                    onCheckedChange={(marcado) => alternar(opcion.valor, marcado === true)}
                  />
                  <span className="flex-1 truncate">{opcion.etiqueta}</span>
                  {opcion.conteo !== undefined && <span className="text-xs text-muted-foreground tabular-nums">{opcion.conteo}</span>}
                </label>
              </li>
            );
          })}
        </ul>
        {activo && (
          <>
            <Separator className="my-1" />
            <Button variant="ghost" size="sm" className="w-full justify-center" onClick={() => alCambiar([])}>
              Limpiar filtro
            </Button>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
