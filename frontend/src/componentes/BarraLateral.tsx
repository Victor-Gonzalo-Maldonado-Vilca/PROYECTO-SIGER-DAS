import { LogOutIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, SearchIcon, StarIcon, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { IconoSiger } from '@/componentes/IconoSiger';
import { GRUPOS, type PantallaNav } from '@/componentes/navegacion';
import { SelectorTema } from '@/componentes/SelectorTema';
import { Avatar, AvatarFallback } from '@/componentes/ui/avatar';
import { Button } from '@/componentes/ui/button';
import { Kbd } from '@/componentes/ui/kbd';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/componentes/ui/tooltip';
import { cn } from '@/lib/utils';

export const CLAVE_FAVORITOS = 'siger-favoritos';

const NOMBRE_ROL: Record<string, string> = { GERENTE: 'Gerente', VENDEDOR: 'Vendedor', MECANICO: 'Mecánico' };

function leerFavoritos(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(CLAVE_FAVORITOS) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function iniciales(nombre: string) {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

interface BarraLateralProps {
  pantallas: readonly PantallaNav[];
  actual: string | undefined;
  alNavegar: (clave: string) => void;
  alBuscar: () => void;
  usuario: { nombreCompleto: string; rol: string };
  alSalir: () => void;
  alColapsar?: () => void;
  // Plegada: una columna de íconos con la pantalla actual marcada (S25).
  compacto?: boolean;
  className?: string;
}

// Sidebar estilo Notion (DESIGN.md §8): logo, búsqueda que abre Ctrl+K, favoritos, grupos por área y usuario abajo.
export function BarraLateral({ pantallas, actual, alNavegar, alBuscar, usuario, alSalir, alColapsar, compacto, className }: BarraLateralProps) {
  if (compacto) return <BarraCompacta {...{ pantallas, actual, alNavegar, alBuscar, usuario, alSalir, alColapsar, className }} />;
  return <BarraCompleta {...{ pantallas, actual, alNavegar, alBuscar, usuario, alSalir, alColapsar, className }} />;
}

function BarraCompleta({ pantallas, actual, alNavegar, alBuscar, usuario, alSalir, alColapsar, className }: BarraLateralProps) {
  const [favoritos, setFavoritos] = useState<string[]>(leerFavoritos);

  const alternarFavorito = (clave: string) => {
    const siguientes = favoritos.includes(clave) ? favoritos.filter((f) => f !== clave) : [...favoritos, clave];
    setFavoritos(siguientes);
    try {
      localStorage.setItem(CLAVE_FAVORITOS, JSON.stringify(siguientes));
    } catch {
      // Sin almacenamiento los favoritos duran solo esta sesión.
    }
  };

  const enFavoritos = favoritos.map((f) => pantallas.find((p) => p.clave === f)).filter((p): p is PantallaNav => !!p);

  const item = (p: PantallaNav, prefijo: string) => {
    const activo = p.clave === actual;
    const esFavorito = favoritos.includes(p.clave);
    return (
      <li key={`${prefijo}-${p.clave}`} className="group/item relative">
        <button
          type="button"
          aria-current={activo ? 'page' : undefined}
          onClick={() => alNavegar(p.clave)}
          className={cn(
            'flex h-7 w-full cursor-pointer items-center gap-2 rounded-sm px-2 pr-8 text-left text-sm text-sidebar-foreground/80 transition-colors duration-[120ms] outline-none hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-[3px] focus-visible:ring-sidebar-ring',
            activo && 'bg-sidebar-accent font-medium text-sidebar-foreground',
          )}
        >
          <p.icono aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
          <span className="truncate">{p.titulo}</span>
        </button>
        {prefijo === 'grupo' && (
          <button
            type="button"
            aria-label={`${esFavorito ? 'Quitar' : 'Agregar'} ${p.titulo} ${esFavorito ? 'de' : 'a'} favoritos`}
            aria-pressed={esFavorito}
            onClick={() => alternarFavorito(p.clave)}
            className={cn(
              'absolute top-1/2 right-1 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-muted-foreground opacity-0 transition-opacity duration-[120ms] outline-none group-hover/item:opacity-100 hover:text-foreground focus-visible:opacity-100 focus-visible:ring-[3px] focus-visible:ring-sidebar-ring',
              esFavorito && 'opacity-100',
            )}
          >
            <StarIcon aria-hidden="true" className={cn('size-3.5', esFavorito && 'fill-current text-tono-amarillo-texto')} />
          </button>
        )}
      </li>
    );
  };

  return (
    <nav aria-label="Menú principal" className={cn('flex h-full flex-col bg-sidebar text-sidebar-foreground', className)}>
      <div className="flex h-12 shrink-0 items-center gap-2 px-3">
        <IconoSiger className="size-6" />
        <span className="flex-1 truncate text-sm font-semibold">SIGER</span>
        {alColapsar && (
          <Button variant="ghost" size="icon-sm" aria-label="Ocultar menú (Ctrl+\)" title="Ocultar menú (Ctrl+\)" onClick={alColapsar}>
            <PanelLeftCloseIcon />
          </Button>
        )}
      </div>

      <div className="px-2 pb-2">
        <button
          type="button"
          onClick={alBuscar}
          className="flex h-7 w-full cursor-pointer items-center gap-2 rounded-sm px-2 text-sm text-muted-foreground transition-colors duration-[120ms] outline-none hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-[3px] focus-visible:ring-sidebar-ring"
        >
          <SearchIcon aria-hidden="true" className="size-4" strokeWidth={1.75} />
          <span className="flex-1 text-left">Buscar</span>
          <Kbd>Ctrl K</Kbd>
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-2 py-2">
        {enFavoritos.length > 0 && (
          <section aria-labelledby="grupo-favoritos">
            <h2 id="grupo-favoritos" className="px-2 pb-1 text-xs font-medium text-muted-foreground">
              Favoritos
            </h2>
            <ul className="flex flex-col gap-px">{enFavoritos.map((p) => item(p, 'favorito'))}</ul>
          </section>
        )}
        {GRUPOS.map((grupo) => {
          const delGrupo = pantallas.filter((p) => p.grupo === grupo);
          if (delGrupo.length === 0) return null;
          const id = `grupo-${grupo.replace(/\s+/g, '-').toLowerCase()}`;
          return (
            <section key={grupo} aria-labelledby={id}>
              <h2 id={id} className="px-2 pb-1 text-xs font-medium text-muted-foreground">
                {grupo}
              </h2>
              <ul className="flex flex-col gap-px">{delGrupo.map((p) => item(p, 'grupo'))}</ul>
            </section>
          );
        })}
      </div>

      <div className="flex shrink-0 flex-col gap-2 border-t border-sidebar-border p-2">
        <SelectorTema conTexto className="w-full" />
        <div className="flex items-center gap-2 rounded-sm px-1 py-1">
          <Avatar className="size-7">
            <AvatarFallback className="text-xs">{iniciales(usuario.nombreCompleto)}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium">{usuario.nombreCompleto}</span>
            <span className="truncate text-xs text-muted-foreground">{NOMBRE_ROL[usuario.rol] ?? usuario.rol}</span>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={alSalir}>
            <LogOutIcon />
          </Button>
        </div>
      </div>
    </nav>
  );
}

// Botón de ícono de la columna plegada; el nombre va en aria-label y en el tooltip de la derecha.
function BotonRiel({ icono: Icono, etiqueta, activo, alPulsar }: { icono: LucideIcon; etiqueta: string; activo?: boolean; alPulsar: () => void }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={etiqueta}
          aria-current={activo ? 'page' : undefined}
          onClick={alPulsar}
          className={cn(
            'flex size-9 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors duration-[120ms] outline-none hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-[3px] focus-visible:ring-sidebar-ring',
            activo && 'bg-sidebar-accent text-sidebar-foreground',
          )}
        >
          <Icono aria-hidden="true" className="size-4" strokeWidth={activo ? 2 : 1.75} />
        </button>
      </TooltipTrigger>
      <TooltipContent side="right">{etiqueta}</TooltipContent>
    </Tooltip>
  );
}

function BarraCompacta({ pantallas, actual, alNavegar, alBuscar, usuario, alSalir, alColapsar, className }: BarraLateralProps) {
  const grupos = GRUPOS.map((grupo) => pantallas.filter((p) => p.grupo === grupo)).filter((g) => g.length > 0);
  return (
    <TooltipProvider>
      <nav aria-label="Menú principal" className={cn('flex h-full flex-col items-center bg-sidebar text-sidebar-foreground', className)}>
        <div className="flex h-12 shrink-0 items-center">
          <IconoSiger className="size-6" />
        </div>
        <div className="flex flex-col items-center gap-px pb-2">
          {alColapsar && <BotonRiel icono={PanelLeftOpenIcon} etiqueta="Mostrar menú (Ctrl+\)" alPulsar={alColapsar} />}
          <BotonRiel icono={SearchIcon} etiqueta="Buscar" alPulsar={alBuscar} />
        </div>
        <div className="flex w-full flex-1 flex-col items-center overflow-y-auto overscroll-contain py-2 [scrollbar-width:none]">
          {grupos.map((delGrupo, i) => (
            <ul key={delGrupo[0].grupo} aria-label={delGrupo[0].grupo} className={cn('flex flex-col items-center gap-px', i > 0 && 'mt-2 border-t border-sidebar-border pt-2')}>
              {delGrupo.map((p) => (
                <li key={p.clave}>
                  <BotonRiel icono={p.icono} etiqueta={p.titulo} activo={p.clave === actual} alPulsar={() => alNavegar(p.clave)} />
                </li>
              ))}
            </ul>
          ))}
        </div>
        <div className="flex shrink-0 flex-col items-center gap-2 border-t border-sidebar-border py-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <span
                tabIndex={0}
                aria-label={`${usuario.nombreCompleto}, ${NOMBRE_ROL[usuario.rol] ?? usuario.rol}`}
                className="rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-sidebar-ring"
              >
                <Avatar className="size-7">
                  <AvatarFallback className="text-xs">{iniciales(usuario.nombreCompleto)}</AvatarFallback>
                </Avatar>
              </span>
            </TooltipTrigger>
            <TooltipContent side="right">
              {usuario.nombreCompleto} · {NOMBRE_ROL[usuario.rol] ?? usuario.rol}
            </TooltipContent>
          </Tooltip>
          <BotonRiel icono={LogOutIcon} etiqueta="Cerrar sesión" alPulsar={alSalir} />
        </div>
      </nav>
    </TooltipProvider>
  );
}
