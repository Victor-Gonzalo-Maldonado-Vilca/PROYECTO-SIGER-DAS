import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/componentes/ui/button';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/componentes/ui/command';
import { agruparPorArea, type ItemNavegacion } from '@/config/navegacion';

interface Props {
  pantallas: ReadonlyArray<ItemNavegacion>;
  alNavegar: (clave: string) => void;
}

// S11: Ctrl+K complementa al menú y recibe solo las pantallas permitidas.
export function BuscadorGlobal({ pantallas, alNavegar }: Props) {
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      // Con un modal abierto, navegar perdería el formulario en curso.
      const hayModal = document.querySelector('.fondo-modal, [role="dialog"], [role="alertdialog"]') !== null;
      setAbierto((v) => !v && !hayModal);
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, []);

  const elegir = (clave: string) => {
    setAbierto(false);
    alNavegar(clave);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="text-muted-foreground"
        aria-keyshortcuts="Control+K Meta+K"
        onClick={() => setAbierto(true)}
      >
        <Search aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">Buscar pantalla</span>
        <kbd className="hidden rounded-sm border bg-muted px-1 font-sans text-xs sm:inline">Ctrl K</kbd>
      </Button>
      <CommandDialog open={abierto} onOpenChange={setAbierto} showCloseButton={false}>
        <CommandInput placeholder="Buscar pantalla…" aria-label="Buscar pantalla" />
        <CommandList className="overscroll-contain">
          <CommandEmpty>Ninguna pantalla coincide con la búsqueda.</CommandEmpty>
          {agruparPorArea(pantallas).map(({ area, pantallas: delArea }) => (
            <CommandGroup key={area} heading={area}>
              {delArea.map(({ clave, titulo, Icono }) => (
                <CommandItem key={clave} value={titulo} keywords={[area]} onSelect={() => elegir(clave)}>
                  <Icono aria-hidden="true" />
                  {titulo}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
        </CommandList>
      </CommandDialog>
    </>
  );
}
