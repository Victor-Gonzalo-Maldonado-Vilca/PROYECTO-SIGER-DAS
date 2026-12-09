import { useQueryClient } from '@tanstack/react-query';
import {
  BikeIcon,
  ChartColumnIcon,
  ChartLineIcon,
  ClipboardCheckIcon,
  FileTextIcon,
  IdCardIcon,
  LandmarkIcon,
  LayoutGridIcon,
  Link2Icon,
  MenuIcon,
  PackageIcon,
  ReceiptIcon,
  SearchIcon,
  ShieldCheckIcon,
  TagsIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  TruckIcon,
  UserCogIcon,
  UsersIcon,
  WalletIcon,
  WrenchIcon,
} from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useState, type ComponentType } from 'react';
import { api, sesionGuardada } from './api/cliente';
import { BarraLateral } from './componentes/BarraLateral';
import { EstadoVacio } from './componentes/EstadoVacio';
import type { PantallaNav } from './componentes/navegacion';
import { EVENTO_ABRIR_PALETA, PaletaComandos } from './componentes/PaletaComandos';
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from './componentes/ui/breadcrumb';
import { Button } from './componentes/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from './componentes/ui/sheet';
import { Toaster } from './componentes/ui/sonner';
import { Spinner } from './componentes/ui/spinner';
import { TooltipProvider } from './componentes/ui/tooltip';
import { useSesion } from './estado/sesion';
import { cn } from './lib/utils';
import Login from './paginas/Login';
import type { Usuario } from './tipos';

// Una pieza por pantalla: el login no descarga el código de las 19 pantallas (ADR 0009).
const Clientes = lazy(() => import('./paginas/Clientes'));
const Comprobantes = lazy(() => import('./paginas/Comprobantes'));
const Conformidades = lazy(() => import('./paginas/Conformidades'));
const DatosFiscales = lazy(() => import('./paginas/DatosFiscales'));
const Inventario = lazy(() => import('./paginas/Inventario'));
const OrdenesServicio = lazy(() => import('./paginas/OrdenesServicio'));
const Personal = lazy(() => import('./paginas/Personal'));
const Sueldos = lazy(() => import('./paginas/Sueldos'));
const Usuarios = lazy(() => import('./paginas/Usuarios'));
const Perfiles = lazy(() => import('./paginas/Perfiles'));
const Proformas = lazy(() => import('./paginas/Proformas'));
const Proveedores = lazy(() => import('./paginas/Proveedores'));
const Gastos = lazy(() => import('./paginas/Gastos'));
const Ingresos = lazy(() => import('./paginas/Ingresos'));
const EstadisticasVentas = lazy(() => import('./paginas/EstadisticasVentas'));
const ReportesFinancieros = lazy(() => import('./paginas/ReportesFinancieros'));
const TiposTransaccion = lazy(() => import('./paginas/TiposTransaccion'));
const VentasMoto = lazy(() => import('./paginas/VentasMoto'));
const VincularComprobante = lazy(() => import('./paginas/VincularComprobante'));

/** Pantallas implementadas, el módulo que las habilita (RBAC), el único rol permitido si aplica y su lugar en el sidebar. */
const PANTALLAS: ReadonlyArray<
  PantallaNav & {
    modulo: string;
    rol?: string;
    componente: ComponentType<{ usuario: Usuario }>;
  }
> = [
  { clave: 'ventas-moto', titulo: 'Venta de motos', grupo: 'Ventas', icono: BikeIcon, modulo: 'MOD-04', componente: VentasMoto },
  { clave: 'proformas', titulo: 'Proformas', grupo: 'Ventas', icono: FileTextIcon, modulo: 'MOD-04', componente: Proformas },
  { clave: 'clientes', titulo: 'Clientes', grupo: 'Ventas', icono: UsersIcon, modulo: 'MOD-05', componente: Clientes },
  { clave: 'comprobantes', titulo: 'Comprobantes', grupo: 'Ventas', icono: ReceiptIcon, modulo: 'MOD-08', componente: Comprobantes },
  // EDU-0018 (ILA-0071 a ILA-0074): datos fiscales, solo el Gerente
  { clave: 'datos-fiscales', titulo: 'Datos fiscales', grupo: 'Ventas', icono: LandmarkIcon, modulo: 'MOD-08', rol: 'GERENTE', componente: DatosFiscales },
  { clave: 'ordenes', titulo: 'Órdenes de servicio', grupo: 'Taller', icono: WrenchIcon, modulo: 'MOD-02', componente: OrdenesServicio },
  { clave: 'conformidades', titulo: 'Conformidad de servicio', grupo: 'Taller', icono: ClipboardCheckIcon, modulo: 'MOD-02', componente: Conformidades },
  // ILA-0007: solo el Administrador (ACT-0001)
  { clave: 'vincular', titulo: 'Vincular comprobante', grupo: 'Taller', icono: Link2Icon, modulo: 'MOD-02', rol: 'GERENTE', componente: VincularComprobante },
  { clave: 'inventario', titulo: 'Inventario', grupo: 'Inventario', icono: PackageIcon, modulo: 'MOD-03', componente: Inventario },
  { clave: 'proveedores', titulo: 'Proveedores', grupo: 'Inventario', icono: TruckIcon, modulo: 'MOD-06', componente: Proveedores },
  { clave: 'tipos-transaccion', titulo: 'Tipos de transacción', grupo: 'Finanzas', icono: TagsIcon, modulo: 'MOD-09', componente: TiposTransaccion },
  { clave: 'gastos', titulo: 'Gastos operativos', grupo: 'Finanzas', icono: TrendingDownIcon, modulo: 'MOD-09', componente: Gastos },
  { clave: 'ingresos', titulo: 'Ingresos', grupo: 'Finanzas', icono: TrendingUpIcon, modulo: 'MOD-09', componente: Ingresos },
  { clave: 'reportes', titulo: 'Reportes financieros', grupo: 'Finanzas', icono: ChartColumnIcon, modulo: 'MOD-09', componente: ReportesFinancieros },
  { clave: 'estadisticas-ventas', titulo: 'Estadísticas de ventas', grupo: 'Finanzas', icono: ChartLineIcon, modulo: 'MOD-09', componente: EstadisticasVentas },
  // ILA-0027: MOD-07 es financiero, solo lo habilita el perfil Gerente
  { clave: 'personal', titulo: 'Personal', grupo: 'Personal y seguridad', icono: IdCardIcon, modulo: 'MOD-07', componente: Personal },
  // EDU-0011: sueldos confidenciales, exclusivos del perfil Gerente
  { clave: 'sueldos', titulo: 'Sueldos', grupo: 'Personal y seguridad', icono: WalletIcon, modulo: 'MOD-07', rol: 'GERENTE', componente: Sueldos },
  // ILA-0067: Gestión de Usuarios (permiso GestionUsuarios = MOD-01)
  { clave: 'usuarios', titulo: 'Usuarios', grupo: 'Personal y seguridad', icono: UserCogIcon, modulo: 'MOD-01', componente: Usuarios },
  // ILA-0031: Gestión de Permisos (perfiles, MOD-01)
  { clave: 'perfiles', titulo: 'Perfiles', grupo: 'Personal y seguridad', icono: ShieldCheckIcon, modulo: 'MOD-01', componente: Perfiles },
];

const CLAVE_SIDEBAR = 'siger-sidebar';

export default function App() {
  const usuario = useSesion((s) => s.usuario);
  const iniciar = useSesion((s) => s.iniciar);
  const cerrar = useSesion((s) => s.cerrar);
  const consultas = useQueryClient();
  const [cargando, setCargando] = useState(true);
  const [pantalla, setPantalla] = useState<string | null>(null);
  const [colapsado, setColapsado] = useState(() => localStorage.getItem(CLAVE_SIDEBAR) === 'oculto');
  const [menuMovil, setMenuMovil] = useState(false);

  // Recupera la sesión si el token sigue siendo válido.
  useEffect(() => {
    if (!sesionGuardada.leer()) {
      setCargando(false);
      return;
    }
    api
      .get<Usuario>('/auth/yo')
      .then((r) => iniciar(r.data))
      .catch(() => sesionGuardada.borrar())
      .finally(() => setCargando(false));
  }, [iniciar]);

  const cerrarSesion = () => {
    cerrar();
    consultas.clear();
    setPantalla(null);
  };

  // CU-SEG-06: si el backend revoca la sesión (cuenta desactivada o token vencido), se vuelve al login.
  useEffect(() => {
    const id = api.interceptors.response.use(undefined, (error: unknown) => {
      const respuesta = (error as { response?: { status?: number }; config?: { url?: string } }) ?? {};
      if (respuesta.response?.status === 401 && respuesta.config?.url !== '/auth/login') {
        cerrar();
        consultas.clear();
        setPantalla(null);
      }
      return Promise.reject(error);
    });
    return () => api.interceptors.response.eject(id);
  }, [cerrar, consultas]);

  const alternarSidebar = useCallback(() => {
    setColapsado((c) => {
      localStorage.setItem(CLAVE_SIDEBAR, c ? 'visible' : 'oculto');
      return !c;
    });
  }, []);

  // Ctrl+\ oculta o muestra el sidebar, como en Notion (DESIGN.md §8).
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === '\\' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        alternarSidebar();
      }
    };
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [alternarSidebar]);

  if (cargando)
    return (
      <div className="grid min-h-dvh place-items-center">
        <Spinner className="size-5 text-muted-foreground" />
      </div>
    );
  if (!usuario)
    return (
      <>
        <Login alIngresar={iniciar} />
        <Toaster />
      </>
    );

  const permitidas = PANTALLAS.filter((p) => usuario.modulos.includes(p.modulo) && (!p.rol || p.rol === usuario.rol));
  const actual = permitidas.find((p) => p.clave === pantalla) ?? permitidas[0];
  const Pantalla = actual?.componente;

  const navegar = (clave: string) => {
    setPantalla(clave);
    setMenuMovil(false);
    window.scrollTo({ top: 0 });
  };
  const abrirPaleta = () => {
    setMenuMovil(false);
    window.dispatchEvent(new Event(EVENTO_ABRIR_PALETA));
  };

  const barra = (alColapsar?: () => void, compacto?: boolean) => (
    <BarraLateral
      compacto={compacto}
      pantallas={permitidas}
      actual={actual?.clave}
      alNavegar={navegar}
      alBuscar={abrirPaleta}
      usuario={usuario}
      alSalir={cerrarSesion}
      alColapsar={alColapsar}
    />
  );

  return (
    <TooltipProvider>
      <div className="flex min-h-dvh bg-background">
        {/* Plegada queda una columna de íconos (S25); Ctrl+\ alterna. */}
        <aside className={cn('sticky top-0 hidden h-dvh shrink-0 border-r border-sidebar-border md:block', colapsado ? 'w-14' : 'w-[248px]')}>
          {barra(alternarSidebar, colapsado)}
        </aside>

        <Sheet open={menuMovil} onOpenChange={setMenuMovil}>
          <SheetContent side="left" mostrarCerrar={false} className="w-[280px] p-0 md:hidden">
            <SheetTitle className="sr-only">Menú principal</SheetTitle>
            <SheetDescription className="sr-only">Pantallas de SIGER agrupadas por área</SheetDescription>
            {barra()}
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center gap-2 border-b bg-background/90 px-3 backdrop-blur-sm md:px-4">
            <Button variant="ghost" size="icon-sm" className="md:hidden" aria-label="Abrir menú" onClick={() => setMenuMovil(true)}>
              <MenuIcon />
            </Button>
            {actual && (
              <Breadcrumb className="min-w-0 flex-1">
                <BreadcrumbList>
                  <BreadcrumbItem className="hidden sm:inline-flex">{actual.grupo}</BreadcrumbItem>
                  <BreadcrumbSeparator className="hidden sm:inline-flex" />
                  <BreadcrumbItem>
                    <BreadcrumbPage>{actual.titulo}</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            )}
            <Button variant="ghost" size="icon-sm" className="ml-auto" aria-label="Buscar (Ctrl+K)" title="Buscar (Ctrl+K)" onClick={abrirPaleta}>
              <SearchIcon />
            </Button>
          </header>

          <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 md:px-6 md:py-8">
            {Pantalla ? (
              <Suspense
                fallback={
                  <div className="grid min-h-[50dvh] place-items-center">
                    <Spinner className="size-5 text-muted-foreground" />
                  </div>
                }
              >
                <Pantalla key={actual.clave} usuario={usuario} />
              </Suspense>
            ) : (
              <EstadoVacio icono={LayoutGridIcon} titulo="Sin pantallas disponibles" descripcion="Su perfil no tiene módulos implementados todavía." />
            )}
          </main>
        </div>
      </div>
      <PaletaComandos pantallas={permitidas} alNavegar={navegar} alSalir={cerrarSesion} />
      <Toaster />
    </TooltipProvider>
  );
}
