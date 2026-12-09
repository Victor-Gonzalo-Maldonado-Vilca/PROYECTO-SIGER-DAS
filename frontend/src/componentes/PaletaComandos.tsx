import { LogOutIcon, MonitorIcon, MoonIcon, SunIcon } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { useEffect, useState } from 'react';
import { GRUPOS, type PantallaNav } from '@/componentes/navegacion';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/componentes/ui/command';
import { useTema } from '@/estado/tema';

// El sidebar abre la paleta con este evento; así no hace falta un estado compartido.
export const EVENTO_ABRIR_PALETA = 'siger:abrir-paleta';

// Coincidencia por subcadena sin tildes ni mayúsculas: la difusa de cmdk ponía "Clientes" primero al buscar "inv".
const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const coincide = (valor: string, busqueda: string) => (normalizar(valor).includes(normalizar(busqueda.trim())) ? 1 : 0);

interface PaletaComandosProps {
  pantallas: readonly PantallaNav[];
  alNavegar: (clave: string) => void;
  alSalir: () => void;
}

// Ctrl+K (⌘K en Mac): saltar a cualquier pantalla o acción frecuente. Sin animación: es una acción de teclado.
export function PaletaComandos({ pantallas, alNavegar, alSalir }: PaletaComandosProps) {
  const [abierta, setAbierta] = useState(false);
  const cambiarTema = useTema((s) => s.cambiarTema);

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setAbierta((a) => !a);
      }
    };
    const alPedir = () => setAbierta(true);
    document.addEventListener('keydown', alTeclear);
    window.addEventListener(EVENTO_ABRIR_PALETA, alPedir);
    return () => {
      document.removeEventListener('keydown', alTeclear);
      window.removeEventListener(EVENTO_ABRIR_PALETA, alPedir);
    };
  }, []);

  const ejecutar = (accion: () => void) => {
    setAbierta(false);
    accion();
  };

  return (
    <DialogPrimitive.Root open={abierta} onOpenChange={setAbierta}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/30" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed top-[12dvh] left-1/2 z-50 w-[calc(100%-32px)] max-w-xl -translate-x-1/2 overflow-hidden rounded-lg border border-transparent bg-popover shadow-lg outline-none"
        >
          <DialogPrimitive.Title className="sr-only">Paleta de comandos</DialogPrimitive.Title>
          <Command loop filter={coincide}>
            <CommandInput placeholder="Buscar pantallas y acciones…" autoFocus />
            <CommandList>
              <CommandEmpty>Sin resultados.</CommandEmpty>
              {GRUPOS.map((grupo) => {
                const delGrupo = pantallas.filter((p) => p.grupo === grupo);
                if (delGrupo.length === 0) return null;
                return (
                  <CommandGroup key={grupo} heading={grupo}>
                    {delGrupo.map((p) => (
                      <CommandItem key={p.clave} value={`${p.titulo} ${grupo}`} onSelect={() => ejecutar(() => alNavegar(p.clave))}>
                        <p.icono />
                        {p.titulo}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                );
              })}
              <CommandGroup heading="Preferencias">
                <CommandItem value="Tema claro" onSelect={() => ejecutar(() => cambiarTema('claro'))}>
                  <SunIcon />
                  Tema claro
                </CommandItem>
                <CommandItem value="Tema oscuro" onSelect={() => ejecutar(() => cambiarTema('oscuro'))}>
                  <MoonIcon />
                  Tema oscuro
                </CommandItem>
                <CommandItem value="Tema del sistema" onSelect={() => ejecutar(() => cambiarTema('sistema'))}>
                  <MonitorIcon />
                  Tema del sistema
                </CommandItem>
                <CommandItem value="Cerrar sesión salir" onSelect={() => ejecutar(alSalir)}>
                  <LogOutIcon />
                  Cerrar sesión
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
