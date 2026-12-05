import { Search } from 'lucide-react';
import type { FormEvent } from 'react';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';

interface Props {
  etiqueta: string;
  placeholder: string;
  texto: string;
  alCambiar: (texto: string) => void;
  alBuscar: (e: FormEvent) => void;
  alLimpiar: () => void;
  // El botón de limpiar solo aparece cuando hay algo que limpiar.
  hayFiltro: boolean;
}

// D13: búsqueda por servidor dentro de la barra de herramientas de la tabla.
export function BusquedaServidor({ etiqueta, placeholder, texto, alCambiar, alBuscar, alLimpiar, hayFiltro }: Props) {
  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={alBuscar} role="search">
      <div className="relative w-full sm:w-72">
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          className="pl-9"
          placeholder={placeholder}
          aria-label={etiqueta}
          maxLength={120}
          value={texto}
          onChange={(e) => alCambiar(e.target.value)}
        />
      </div>
      <Button type="submit" variant="outline">
        Buscar
      </Button>
      {hayFiltro && (
        <Button type="button" variant="ghost" onClick={alLimpiar}>
          Limpiar filtro
        </Button>
      )}
    </form>
  );
}
