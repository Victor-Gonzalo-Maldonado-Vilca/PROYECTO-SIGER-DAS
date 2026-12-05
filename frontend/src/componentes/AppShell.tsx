import type { ReactNode } from 'react';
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
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/componentes/ui/sidebar';
import type { ItemNavegacion } from '@/config/navegacion';
import type { Usuario } from '@/tipos';

interface Props {
  usuario: Usuario;
  pantallas: ReadonlyArray<ItemNavegacion>;
  actual?: ItemNavegacion;
  alNavegar: (clave: string) => void;
  alSalir: () => void;
  children: ReactNode;
}

// S11: sidebar por áreas, header compacto y contenedor principal.
export function AppShell({ usuario, pantallas, actual, alNavegar, alSalir, children }: Props) {
  return (
    <SidebarProvider>
      <MenuLateral pantallas={pantallas} actual={actual?.clave} alNavegar={alNavegar} />
      <SidebarInset className="min-w-0 print:static">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-card px-3 print:hidden">
          <SidebarTrigger />
          {actual && (
            <Breadcrumb className="min-w-0">
              <BreadcrumbList className="flex-nowrap">
                <BreadcrumbItem className="hidden sm:inline-flex">{actual.area}</BreadcrumbItem>
                <BreadcrumbSeparator className="hidden sm:block" />
                <BreadcrumbItem className="min-w-0">
                  <BreadcrumbPage className="truncate">{actual.titulo}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          )}
          <div className="ml-auto flex items-center gap-1">
            <BuscadorGlobal pantallas={pantallas} alNavegar={alNavegar} />
            <MenuUsuario usuario={usuario} alSalir={alSalir} />
          </div>
        </header>
        <div className="mx-auto w-full max-w-7xl p-4 md:p-page">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
