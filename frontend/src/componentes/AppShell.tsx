import { useState, type ReactNode } from 'react';
import { BuscadorGlobal } from '@/componentes/BuscadorGlobal';
import { MenuLateral } from '@/componentes/MenuLateral';
import { MenuUsuario } from '@/componentes/MenuUsuario';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/componentes/ui/breadcrumb';
import { SIDEBAR_COOKIE_NAME, SidebarProvider, SidebarTrigger } from '@/componentes/ui/sidebar';
import type { ItemNavegacion } from '@/config/navegacion';
import { useInterfaz } from '@/estado/interfaz';
import type { Usuario } from '@/tipos';

interface Props {
  usuario: Usuario;
  pantallas: ReadonlyArray<ItemNavegacion>;
  actual?: ItemNavegacion;
  alNavegar: (clave: string) => void;
  alSalir: () => void;
  children: ReactNode;
}

// S11/S15: manda la última elección; sin ella, compacta por debajo de escritorio.
function menuExpandido() {
  const guardado = document.cookie.match(new RegExp(`(?:^|; )${SIDEBAR_COOKIE_NAME}=(true|false)`))?.[1];
  return guardado ? guardado === 'true' : window.innerWidth >= 1024;
}

// S11: sidebar por áreas, header compacto y contenedor principal.
export function AppShell({ usuario, pantallas, actual, alNavegar, alSalir, children }: Props) {
  const [expandidoAlInicio] = useState(menuExpandido);
  const pestana = useInterfaz((s) => s.pestana);
  return (
    <SidebarProvider defaultOpen={expandidoAlInicio}>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-30 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground print:hidden"
      >
        Saltar al contenido
      </a>
      <MenuLateral pantallas={pantallas} actual={actual?.clave} alNavegar={alNavegar} />
      <div className="relative flex w-full min-w-0 flex-1 flex-col bg-background print:static">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-card px-3 print:hidden">
          <SidebarTrigger />
          {actual && (
            <Breadcrumb className="min-w-0">
              <BreadcrumbList className="flex-nowrap">
                <BreadcrumbItem className="hidden sm:inline-flex">{actual.area}</BreadcrumbItem>
                <BreadcrumbSeparator className="hidden sm:block" />
                <BreadcrumbItem className="min-w-0">
                  {pestana ? <span className="truncate">{actual.titulo}</span> : <BreadcrumbPage className="truncate">{actual.titulo}</BreadcrumbPage>}
                </BreadcrumbItem>
                {/* D14: la pestaña activa de la pantalla también se ve arriba. */}
                {pestana && (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem className="min-w-0">
                      <BreadcrumbPage className="truncate">{pestana}</BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                )}
              </BreadcrumbList>
            </Breadcrumb>
          )}
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <BuscadorGlobal pantallas={pantallas} alNavegar={alNavegar} />
            <MenuUsuario usuario={usuario} alSalir={alSalir} />
          </div>
        </header>
        <main id="contenido" tabIndex={-1} className="mx-auto w-full max-w-7xl p-4 md:p-page">
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
