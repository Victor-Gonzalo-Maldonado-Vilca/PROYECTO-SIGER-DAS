import { SearchIcon, XIcon } from 'lucide-react';
import { useRef } from 'react';
import { Input } from '@/componentes/ui/input';
import { cn } from '@/lib/utils';

interface BuscadorProps {
  etiqueta: string;
  valor: string;
  alCambiar: (valor: string) => void;
  placeholder?: string;
  deshabilitado?: boolean;
  className?: string;
}

// Caja de búsqueda con ícono y botón de limpiar; Escape también limpia.
export function Buscador({ etiqueta, valor, alCambiar, placeholder, deshabilitado, className }: BuscadorProps) {
  const caja = useRef<HTMLInputElement>(null);

  const limpiar = () => {
    alCambiar('');
    caja.current?.focus();
  };

  return (
    <div data-slot="buscador" className={cn('relative w-full max-w-80', className)}>
      <SearchIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        ref={caja}
        type="search"
        aria-label={etiqueta}
        placeholder={placeholder}
        value={valor}
        disabled={deshabilitado}
        autoComplete="off"
        onChange={(evento) => alCambiar(evento.target.value)}
        onKeyDown={(evento) => {
          if (evento.key === 'Escape' && valor) {
            evento.preventDefault();
            limpiar();
          }
        }}
        className="pr-8 pl-8"
      />
      {valor && !deshabilitado && (
        <button
          type="button"
          aria-label="Limpiar búsqueda"
          onClick={limpiar}
          className="absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-muted-foreground outline-none transition-colors duration-[120ms] hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          <XIcon className="size-3.5" />
        </button>
      )}
    </div>
  );
}
