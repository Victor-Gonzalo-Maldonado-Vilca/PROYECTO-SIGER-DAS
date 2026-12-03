import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api, sesionGuardada } from './api/cliente';
import { useSesion } from './estado/sesion';
import Clientes from './paginas/Clientes';
import Comprobantes from './paginas/Comprobantes';
import Conformidades from './paginas/Conformidades';
import DatosFiscales from './paginas/DatosFiscales';
import Inventario from './paginas/Inventario';
import Login from './paginas/Login';
import OrdenesServicio from './paginas/OrdenesServicio';
import Personal from './paginas/Personal';
import Sueldos from './paginas/Sueldos';
import Usuarios from './paginas/Usuarios';
import Perfiles from './paginas/Perfiles';
import Proformas from './paginas/Proformas';
import Proveedores from './paginas/Proveedores';
import Gastos from './paginas/Gastos';
import Ingresos from './paginas/Ingresos';
import EstadisticasVentas from './paginas/EstadisticasVentas';
import ReportesFinancieros from './paginas/ReportesFinancieros';
import TiposTransaccion from './paginas/TiposTransaccion';
import VentasMoto from './paginas/VentasMoto';
import VincularComprobante from './paginas/VincularComprobante';
import type { Usuario } from './tipos';

/** Pantallas implementadas, el módulo que las habilita (RBAC) y, si aplica, el único rol permitido. */
const PANTALLAS: ReadonlyArray<{
  clave: string;
  titulo: string;
  modulo: string;
  rol?: string;
  componente: (props: { usuario: Usuario }) => JSX.Element;
}> = [
  { clave: 'ventas-moto', titulo: 'Venta de motos', modulo: 'MOD-04', componente: VentasMoto },
  { clave: 'proformas', titulo: 'Proformas', modulo: 'MOD-04', componente: Proformas },
  { clave: 'ordenes', titulo: 'Órdenes de servicio', modulo: 'MOD-02', componente: OrdenesServicio },
  { clave: 'conformidades', titulo: 'Conformidad de servicio', modulo: 'MOD-02', componente: Conformidades },
  // ILA-0007: solo el Administrador (ACT-0001)
  { clave: 'vincular', titulo: 'Vincular comprobante', modulo: 'MOD-02', rol: 'GERENTE', componente: VincularComprobante },
  { clave: 'inventario', titulo: 'Inventario', modulo: 'MOD-03', componente: Inventario },
  { clave: 'clientes', titulo: 'Clientes', modulo: 'MOD-05', componente: Clientes },
  { clave: 'proveedores', titulo: 'Proveedores', modulo: 'MOD-06', componente: Proveedores },
  { clave: 'comprobantes', titulo: 'Comprobantes', modulo: 'MOD-08', componente: Comprobantes },
  // EDU-0018 (ILA-0071 a ILA-0074): datos fiscales, solo el Gerente
  { clave: 'datos-fiscales', titulo: 'Datos fiscales', modulo: 'MOD-08', rol: 'GERENTE', componente: DatosFiscales },
  // ILA-0027: MOD-07 es financiero, solo lo habilita el perfil Gerente
  { clave: 'personal', titulo: 'Personal', modulo: 'MOD-07', componente: Personal },
  // EDU-0011: sueldos confidenciales, exclusivos del perfil Gerente
  { clave: 'sueldos', titulo: 'Sueldos', modulo: 'MOD-07', rol: 'GERENTE', componente: Sueldos },
  // ILA-0067: Gestión de Usuarios (permiso GestionUsuarios = MOD-01)
  { clave: 'usuarios', titulo: 'Usuarios', modulo: 'MOD-01', componente: Usuarios },
  // ILA-0031: Gestión de Permisos (perfiles, MOD-01)
  { clave: 'perfiles', titulo: 'Perfiles', modulo: 'MOD-01', componente: Perfiles },
  { clave: 'tipos-transaccion', titulo: 'Tipos de transacción', modulo: 'MOD-09', componente: TiposTransaccion },
  { clave: 'gastos', titulo: 'Gastos operativos', modulo: 'MOD-09', componente: Gastos },
  { clave: 'ingresos', titulo: 'Ingresos', modulo: 'MOD-09', componente: Ingresos },
  { clave: 'reportes', titulo: 'Reportes financieros', modulo: 'MOD-09', componente: ReportesFinancieros },
  { clave: 'estadisticas-ventas', titulo: 'Estadísticas de ventas', modulo: 'MOD-09', componente: EstadisticasVentas },
];

export default function App() {
  const usuario = useSesion((s) => s.usuario);
  const iniciar = useSesion((s) => s.iniciar);
  const cerrar = useSesion((s) => s.cerrar);
  const consultas = useQueryClient();
  const [cargando, setCargando] = useState(true);
  const [pantalla, setPantalla] = useState<string | null>(null);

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

  if (cargando) return <p className="centrado">Cargando…</p>;
  if (!usuario) return <Login alIngresar={iniciar} />;

  const permitidas = PANTALLAS.filter((p) => usuario.modulos.includes(p.modulo) && (!p.rol || p.rol === usuario.rol));
  const actual = permitidas.find((p) => p.clave === pantalla) ?? permitidas[0];
  const Pantalla = actual?.componente;

  return (
    <div className="app">
      <header className="barra">
        <strong>SIGER</strong>
        <nav>
          {permitidas.map((p) => (
            <button
              key={p.clave}
              className={`pestana ${p.clave === actual?.clave ? 'activo' : ''}`}
              onClick={() => setPantalla(p.clave)}
            >
              {p.titulo}
            </button>
          ))}
        </nav>
        <div className="usuario">
          <span>
            {usuario.nombreCompleto} · {usuario.rol}
          </span>
          <button className="secundario" onClick={cerrarSesion}>
            Salir
          </button>
        </div>
      </header>
      <main>
        {Pantalla ? <Pantalla key={actual.clave} usuario={usuario} /> :<p className="aviso">Su perfil no tiene módulos implementados todavía.</p>}
      </main>
    </div>
  );
}
