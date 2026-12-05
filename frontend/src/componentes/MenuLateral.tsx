import { AppBrand } from '@/componentes/AppBrand';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/componentes/ui/sidebar';
import { agruparPorArea, type ItemNavegacion } from '@/config/navegacion';

interface Props {
  pantallas: ReadonlyArray<ItemNavegacion>;
  actual?: string;
  alNavegar: (clave: string) => void;
}

export function MenuLateral({ pantallas, actual, alNavegar }: Props) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const compacta = state === 'collapsed' && !isMobile;

  const abrir = (clave: string) => {
    alNavegar(clave);
    setOpenMobile(false);
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 justify-center border-b border-sidebar-border px-3 text-sidebar-primary group-data-[collapsible=icon]:px-2">
        <AppBrand variante={compacta ? 'compacta' : 'completa'} />
      </SidebarHeader>
      <SidebarContent className="overscroll-contain">
        <nav aria-label="Menú principal">
          {agruparPorArea(pantallas).map(({ area, pantallas: delArea }) => (
            <SidebarGroup key={area} className="py-1">
              <SidebarGroupLabel className="text-sidebar-muted">{area}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {delArea.map(({ clave, titulo, Icono }) => (
                    <SidebarMenuItem key={clave}>
                      <SidebarMenuButton
                        type="button"
                        tooltip={titulo}
                        isActive={clave === actual}
                        aria-current={clave === actual ? 'page' : undefined}
                        className="text-sidebar-foreground"
                        onClick={() => abrir(clave)}
                      >
                        <Icono aria-hidden="true" strokeWidth={1.75} />
                        <span>{titulo}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
