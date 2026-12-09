import {
  BikeIcon,
  ChartColumnIcon,
  ChartLineIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleCheckIcon,
  ClipboardCheckIcon,
  FileTextIcon,
  HistoryIcon,
  IdCardIcon,
  LandmarkIcon,
  Link2Icon,
  LockIcon,
  LogOutIcon,
  MonitorIcon,
  MoonIcon,
  MoreHorizontalIcon,
  PackageIcon,
  PackageMinusIcon,
  PackagePlusIcon,
  PanelLeftCloseIcon,
  PlayIcon,
  PlusIcon,
  ReceiptIcon,
  SearchIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SunIcon,
  TagsIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  TruckIcon,
  UserCogIcon,
  UsersIcon,
  WalletIcon,
  WrenchIcon,
  type LucideIcon,
} from 'lucide-react';
import { memo, useEffect, useRef } from 'react';
import { IconoSiger } from '@/componentes/IconoSiger';
import './demo-siger.css';

// Mismas áreas y pantallas que PANTALLAS (App.tsx) y GRUPOS (navegacion.ts), con sus íconos.
const MENU: readonly (readonly [string, readonly (readonly [string, string, LucideIcon])[]])[] = [
  [
    'Ventas',
    [
      ['ventas-moto', 'Venta de motos', BikeIcon],
      ['proformas', 'Proformas', FileTextIcon],
      ['clientes', 'Clientes', UsersIcon],
      ['comprobantes', 'Comprobantes', ReceiptIcon],
      ['datos-fiscales', 'Datos fiscales', LandmarkIcon],
    ],
  ],
  [
    'Taller',
    [
      ['ordenes', 'Órdenes de servicio', WrenchIcon],
      ['conformidades', 'Conformidad de servicio', ClipboardCheckIcon],
      ['vincular', 'Vincular comprobante', Link2Icon],
    ],
  ],
  [
    'Inventario',
    [
      ['inventario', 'Inventario', PackageIcon],
      ['proveedores', 'Proveedores', TruckIcon],
    ],
  ],
  [
    'Finanzas',
    [
      ['tipos-transaccion', 'Tipos de transacción', TagsIcon],
      ['gastos', 'Gastos operativos', TrendingDownIcon],
      ['ingresos', 'Ingresos', TrendingUpIcon],
      ['reportes', 'Reportes financieros', ChartColumnIcon],
      ['estadisticas-ventas', 'Estadísticas de ventas', ChartLineIcon],
    ],
  ],
  [
    'Personal y seguridad',
    [
      ['personal', 'Personal', IdCardIcon],
      ['sueldos', 'Sueldos', WalletIcon],
      ['usuarios', 'Usuarios', UserCogIcon],
      ['perfiles', 'Perfiles', ShieldCheckIcon],
    ],
  ],
];

// Pantallas que la paleta Ctrl K muestra en la demo; el valor de búsqueda incluye el grupo, como en PaletaComandos.
const PALETA: readonly (readonly [string, readonly (readonly [string, LucideIcon])[]])[] = [
  [
    'Ventas',
    [
      ['Venta de motos', BikeIcon],
      ['Proformas', FileTextIcon],
      ['Clientes', UsersIcon],
    ],
  ],
  ['Taller', [['Órdenes de servicio', WrenchIcon]]],
  [
    'Inventario',
    [
      ['Inventario', PackageIcon],
      ['Proveedores', TruckIcon],
    ],
  ],
  ['Finanzas', [['Ingresos', TrendingUpIcon]]],
];

type Nivel = 'ROJO' | 'AMBAR' | 'VERDE' | 'SIN_CONFIGURAR';
// Mismos textos y tonos que SEMAFORO y TONO_SEMAFORO de Inventario.tsx.
const SEMAFORO: Record<Nivel, readonly [string, string]> = {
  ROJO: ['t-red', 'Crítico'],
  AMBAR: ['t-yellow', 'Preventivo'],
  VERDE: ['t-green', 'Óptimo'],
  SIN_CONFIGURAR: ['t-gray', 'Sin configurar'],
};
// En la pestaña de alertas el panel real llama a los niveles por su color.
const NIVEL_ALERTA: Record<Nivel, string> = { ROJO: 'Rojo', AMBAR: 'Ámbar', VERDE: 'Verde', SIN_CONFIGURAR: 'Sin configurar' };

// [código, producto, tipo, categoría, stock, mínimo, precio, código de barras, semáforo]
type Fila = readonly [string, string, string, string, number, number | null, number, string | null, Nivel];

const FILAS: readonly Fila[] = [
  ['PRD-00001', 'Pastillas de freno delanteras', 'Repuesto', 'Frenos', 4, 6, 68, '7750100000011', 'ROJO'],
  ['PRD-00002', 'Cadena de transmisión 428H', 'Repuesto', 'Transmisión', 22, 8, 95, null, 'VERDE'],
  ['PRD-00003', 'Filtro de aceite', 'Repuesto', 'Motor', 0, 10, 24.5, '7750100000035', 'ROJO'],
  ['PRD-00004', 'Bujía NGK CR8E', 'Repuesto', 'Eléctrico', 56, 20, 18, null, 'VERDE'],
  ['PRD-00005', 'Casco integral MT Thunder', 'Accesorio', 'Accesorios', 7, 6, 289.9, null, 'AMBAR'],
  ['PRD-00006', 'Kit de embrague', 'Repuesto', 'Transmisión', 3, 5, 342, null, 'ROJO'],
  ['PRD-00007', 'Aceite Motul 5100 10W-40', 'Repuesto', 'Lubricantes', 48, 24, 52, '7750100000073', 'VERDE'],
  ['PRD-00008', 'Batería Yuasa YTX7L-BS', 'Repuesto', 'Eléctrico', 9, 4, 265, null, 'VERDE'],
  ['PRD-00009', 'Guantes de protección', 'Accesorio', 'Accesorios', 12, null, 45, null, 'SIN_CONFIGURAR'],
  ['PRD-00010', 'Retén de horquilla', 'Repuesto', 'Suspensión', 12, 6, 35, null, 'VERDE'],
];

// La pestaña de alertas lista primero lo que más urge; los productos sin umbral no entran.
const ORDEN_NIVEL: readonly Nivel[] = ['ROJO', 'AMBAR', 'VERDE'];
const ALERTAS = ORDEN_NIVEL.flatMap((n) => FILAS.filter((f) => f[8] === n)).slice(0, 8);

// [fecha, tipo, cantidad, saldo, destino o referencia, responsable]
const KARDEX = [
  ['6/12/2026, 4:10 p. m.', 'Salida', '−2', 4, 'Orden de servicio OS-0318', 'Ana Quispe'],
  ['4/12/2026, 11:42 a. m.', 'Salida', '−4', 6, 'Cliente: Rosa Huamán', 'Ana Quispe'],
  ['28/11/2026, 3:30 p. m.', 'Salida', '−2', 10, 'Orden de servicio OS-0302', 'Carlos Ramos'],
  ['20/11/2026, 9:05 a. m.', 'Entrada', '+12', 12, 'Guía F001-0790', 'Ana Quispe'],
] as const;

const PASOS = [
  { t: 'Encuentra cualquier cosa en segundos', d: 'Pulsa Ctrl K, escribe y llega a cualquier pantalla sin tocar el menú.', ms: 3800 },
  { t: 'Sabe qué reponer antes de que falte', d: 'El semáforo marca lo crítico y lo preventivo, y las alertas lo reúnen en una pestaña.', ms: 7600 },
  { t: 'Cada movimiento, con nombre y fecha', d: 'El kardex muestra quién movió el stock, cuándo y por qué.', ms: 5200 },
  { t: 'El stock al día, sin hojas de cálculo', d: 'Registras una entrada y el stock y el semáforo se actualizan al instante.', ms: 8600 },
] as const;

// Hasta que el texto nuevo terminó de entrar (150 ms de salida + 300 ms de entrada + 100 ms de la descripción).
const LAND = 560;
const CORTE = Symbol('corte');

const dinero = (n: number) => 'S/ ' + n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// El marcado es estático: React lo pinta una vez y la animación lo mueve con clases y refs, sin volver a renderizar.
function DemoSigerBase() {
  const raiz = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const q = (id: string) => el.querySelector(`[data-id="${id}"]`) as HTMLElement;
    const qa = (selector: string) => Array.from(el.querySelectorAll<HTMLElement>(selector));
    const escenario = q('stage');
    const mock = q('mock');
    const cursor = q('cursor');
    const nota = q('note');
    const leyenda = q('capTxt');
    const puntos = qa('.dot');
    const fila0 = q('row0');

    const temporizadores = new Set<number>();
    const espera = (ms: number) =>
      new Promise<void>((resolver) => {
        const t = window.setTimeout(() => {
          temporizadores.delete(t);
          resolver();
        }, ms);
        temporizadores.add(t);
      });

    // La app mide 1440x900; se reduce para caber entera y centrada, y nunca se amplía.
    let escala = 1;
    let paso = 0;
    let mostrado = 0;
    let corrida = 0;
    let corriendo = false;
    let quiere = true;
    let visible = false;

    const posicion = (objetivo: HTMLElement): [number, number] => {
      const m = mock.getBoundingClientRect();
      const r = objetivo.getBoundingClientRect();
      return [(r.left - m.left + r.width / 2) / escala, (r.top - m.top + r.height / 2) / escala];
    };
    const moverA = (objetivo: HTMLElement, dx = 0, dy = 0) => {
      const [x, y] = posicion(objetivo);
      cursor.style.transform = `translate(${x + dx - 4}px,${y + dy - 3}px)`;
      // Cerca del borde derecho la nota va a la izquierda del cursor para no salirse de la ventana.
      cursor.classList.toggle('izq', x + dx > 1100);
    };
    const decir = (texto: string) => {
      if (texto) {
        nota.textContent = texto;
        nota.classList.add('on');
      } else nota.classList.remove('on');
    };
    const botonGuardar = (estado: 'normal' | 'cargando') => {
      q('bSpin').hidden = estado !== 'cargando';
      q('bLabel').textContent = estado === 'cargando' ? 'Registrando…' : 'Registrar entrada';
    };
    const etiquetar = (nivel: Nivel) => {
      const [tono, texto] = SEMAFORO[nivel];
      q('rowTag').className = `tag ${tono}`;
      q('rowTagTxt').textContent = texto;
    };
    const rebote = (e: HTMLElement) => {
      e.classList.remove('bump');
      void e.offsetWidth;
      e.classList.add('bump');
    };
    const abrirMenu = () => {
      q('menu').classList.add('on');
      q('btn0').classList.add('open');
    };
    const cerrarMenu = () => {
      q('menu').classList.remove('on');
      q('btn0').classList.remove('open');
      qa('[data-id="menu"] .hl').forEach((e) => e.classList.remove('hl'));
    };
    const verPestana = (cual: 'prod' | 'alertas') => {
      q('tabProd').classList.toggle('on', cual === 'prod');
      q('tabAl').classList.toggle('on', cual === 'alertas');
      q('pProd').hidden = cual !== 'prod';
      q('pAl').hidden = cual !== 'alertas';
    };

    // Coloca el cursor del capítulo n sin transición.
    const colocarCursor = (n: number) => {
      if (n === 1) moverA(q('fIn'), 60);
      if (n === 2) moverA(q('tabAl'));
      if (n >= 3) moverA(q('btn0'), -40);
    };

    // Pinta el estado del inicio del capítulo n, sin transiciones.
    const pintar = (n: number) => {
      mock.classList.add('instant');
      const inv = n >= 1;
      q('vOtra').hidden = inv;
      q('vOtra').classList.remove('off');
      q('vInv').hidden = !inv;
      mock.classList.toggle('loading', !inv);
      qa('.m-side [data-nav]').forEach((e) => e.toggleAttribute('aria-current', e.dataset.nav === (inv ? 'inventario' : 'clientes')));
      q('crumbG').textContent = inv ? 'Inventario' : 'Ventas';
      q('crumb').textContent = inv ? 'Inventario' : 'Clientes';
      q('urlPath').textContent = inv ? 'inventario' : 'clientes';
      verPestana('prod');
      fila0.classList.remove('hover');
      cerrarMenu();
      q('btn0').classList.remove('pressed');
      q('rowStock').textContent = '4';
      etiquetar('ROJO');
      q('scrim').classList.remove('on');
      q('dlgK').classList.remove('on');
      q('dlgE').classList.remove('on');
      q('typedQ').textContent = '';
      q('fCant').classList.remove('focus');
      botonGuardar('normal');
      q('toast').classList.remove('on');
      q('cmdk').classList.remove('on');
      q('keyhint').classList.remove('on');
      q('typed').textContent = '';
      q('cmdkPh').hidden = false;
      qa('[data-id="cmdk"] [data-k]').forEach((e) => {
        e.hidden = false;
        e.removeAttribute('aria-selected');
      });
      qa('[data-id="cmdk"] [data-g]').forEach((e) => (e.hidden = false));
      decir('');
      cursor.classList.toggle('hide', n === 0);
      colocarCursor(n);
      void mock.offsetWidth;
      mock.classList.remove('instant');
    };

    const ajustar = () => {
      const W = escenario.clientWidth;
      const H = escenario.clientHeight;
      visible = W > 0;
      escala = visible ? Math.min(0.95, W / 1440, H / 900) : 1;
      mock.style.transform = `translate(${(W - 1440 * escala) / 2}px,${(H - 900 * escala) / 2}px) scale(${escala})`;
      if (!corriendo && paso > 0) {
        cursor.style.transition = 'none';
        colocarCursor(paso);
        void cursor.offsetWidth;
        cursor.style.transition = '';
      }
    };

    // Leyenda: el texto sale hacia arriba y entra el siguiente.
    const titular = q('capT');
    const descripcion = q('capD');
    const leyendaPaso = async (n: number) => {
      if (n === mostrado && titular.textContent === PASOS[n].t) return;
      mostrado = n;
      leyenda.classList.add('out');
      await espera(150);
      leyenda.classList.remove('out');
      leyenda.classList.add('pre');
      titular.textContent = PASOS[n].t;
      descripcion.textContent = PASOS[n].d;
      void leyenda.offsetWidth;
      leyenda.classList.remove('pre');
    };
    const marcarPuntos = (n: number, ms: number) =>
      puntos.forEach((p, i) => {
        p.classList.toggle('done', i < n);
        p.toggleAttribute('aria-current', i === n);
        const relleno = p.querySelector('span') as HTMLElement;
        if (typeof relleno.getAnimations === 'function') relleno.getAnimations().forEach((a) => a.cancel());
        if (i === n && ms && typeof relleno.animate === 'function') {
          relleno.animate([{ width: '0%' }, { width: '100%' }], { duration: ms, easing: 'linear', fill: 'forwards' });
        }
      });
    const pausarPuntos = () =>
      puntos.forEach((p) => {
        const relleno = p.querySelector('span') as HTMLElement;
        if (typeof relleno.getAnimations === 'function') relleno.getAnimations().forEach((a) => a.pause());
      });

    async function reproducir(desde: number) {
      const id = ++corrida;
      const w = (ms: number) =>
        espera(ms).then(() => {
          if (id !== corrida) throw CORTE;
        });
      const clic = async (boton?: HTMLElement) => {
        cursor.classList.add('down');
        boton?.classList.add('pressed');
        await w(140);
        cursor.classList.remove('down');
        boton?.classList.remove('pressed');
      };
      // Los capítulos 3 y 4 abren el menú "⋯" de la primera fila y eligen una opción.
      const elegirDelMenu = async (opcion: string, nota1: string, nota2: string) => {
        moverA(q('btn0'));
        decir(nota1);
        await w(860);
        fila0.classList.add('hover');
        await w(160);
        await clic(q('btn0'));
        decir('');
        abrirMenu();
        await w(380);
        const item = q(opcion);
        moverA(item);
        decir(nota2);
        await w(860);
        item.classList.add('hl');
        await w(160);
        await clic();
        decir('');
        cerrarMenu();
        fila0.classList.remove('hover');
        q('scrim').classList.add('on');
      };
      paso = desde;
      try {
        for (;;) {
          pintar(paso);
          void leyendaPaso(paso);
          marcarPuntos(paso, PASOS[paso].ms);
          const t0 = performance.now();
          if (paso === 0) {
            await w(LAND);
            q('keyhint').classList.add('on');
            await w(600);
            q('kCtrl').classList.add('hit');
            await w(120);
            q('kK').classList.add('hit');
            await w(180);
            q('kCtrl').classList.remove('hit');
            q('kK').classList.remove('hit');
            q('keyhint').classList.remove('on');
            q('cmdk').classList.add('on');
            q('scrim').classList.add('on');
            q('cmdkPh').hidden = true;
            const palabra = 'inven';
            for (let i = 1; i <= palabra.length; i++) {
              await w(110);
              const texto = palabra.slice(0, i);
              q('typed').textContent = texto;
              let primero = true;
              qa('[data-id="cmdk"] [data-k]').forEach((e) => {
                const coincide = (e.dataset.k ?? '').includes(texto);
                e.hidden = !coincide;
                e.removeAttribute('aria-selected');
                if (coincide && primero) {
                  e.setAttribute('aria-selected', 'true');
                  primero = false;
                }
              });
              qa('[data-id="cmdk"] [data-g]').forEach((g) => (g.hidden = !g.querySelector('[data-k]:not([hidden])')));
            }
            await w(450);
            // Enter sobre la opción marcada: se ve como un clic breve en la fila de la paleta.
            const elegida = qa('[data-id="cmdk"] [aria-selected="true"]')[0];
            elegida?.classList.add('pressed');
            await w(140);
            elegida?.classList.remove('pressed');
            q('cmdk').classList.remove('on');
            q('scrim').classList.remove('on');
            q('vOtra').classList.add('off');
            await w(180);
            q('vOtra').hidden = true;
            q('vInv').hidden = false;
            q('crumbG').textContent = 'Inventario';
            q('crumb').textContent = 'Inventario';
            q('urlPath').textContent = 'inventario';
            qa('.m-side [data-nav]').forEach((e) => e.toggleAttribute('aria-current', e.dataset.nav === 'inventario'));
            void mock.offsetWidth;
            mock.classList.remove('loading');
            cursor.style.transition = 'none';
            colocarCursor(1);
            void cursor.offsetWidth;
            cursor.style.transition = '';
            await w(300);
            cursor.classList.remove('hide');
          }
          if (paso === 1) {
            await w(LAND);
            colocarCursor(2);
            decir('Ver las alertas de stock');
            await w(860);
            q('tabAl').classList.add('hover');
            await w(160);
            await clic();
            decir('');
            q('tabAl').classList.remove('hover');
            verPestana('alertas');
            await w(500);
            // El cursor recorre un ejemplo de cada color del semáforo, con la regla del dominio (calcularSemaforo).
            for (const [nivel, nota] of [
              ['ROJO', 'Rojo: en el mínimo o por debajo'],
              ['AMBAR', 'Ámbar: cerca del mínimo, conviene reponer'],
              ['VERDE', 'Verde: stock suficiente'],
            ] as const) {
              const etiqueta = q(`al-${nivel}`);
              const filaAlerta = etiqueta.closest('tr');
              moverA(etiqueta, 0, 2);
              filaAlerta?.classList.add('hover');
              decir(nota);
              await w(1500);
              filaAlerta?.classList.remove('hover');
            }
            decir('');
          }
          if (paso === 2) {
            await w(LAND);
            await elegirDelMenu('miKardex', 'Abrir las acciones del producto', 'Ver kardex');
            q('dlgK').classList.add('on');
          }
          if (paso === 3) {
            await w(LAND);
            await elegirDelMenu('miEntrada', 'Abrir las acciones del producto', 'Registrar entrada');
            q('dlgE').classList.add('on');
            await w(420);
            moverA(q('fCant'), 40);
            await w(860);
            q('fCant').classList.add('focus');
            for (const digito of ['1', '12']) {
              await w(150);
              q('typedQ').textContent = digito;
            }
            await w(350);
            const boton = q('btnGuardar');
            moverA(boton, -10);
            decir('Registrar 12 unidades');
            await w(900);
            await clic(boton);
            decir('');
            botonGuardar('cargando');
            await w(600);
            q('dlgE').classList.remove('on');
            q('scrim').classList.remove('on');
            q('rowStock').textContent = '16';
            rebote(q('rowStock'));
            etiquetar('VERDE');
            q('toast').classList.add('on');
          }
          const resto = PASOS[paso].ms - (performance.now() - t0);
          if (resto > 0) await w(resto);
          if (paso === 3) {
            mock.classList.add('fade');
            await w(280);
            paso = 0;
            pintar(0);
            mock.classList.remove('fade');
            await w(200);
          } else paso++;
        }
      } catch (e) {
        if (e !== CORTE) throw e;
      }
    }

    // La demo corre solo si el usuario no la pausó, la pestaña está a la vista y el escenario es visible.
    const sincronizar = () => {
      const debe = quiere && !document.hidden && visible;
      if (debe && !corriendo) {
        corriendo = true;
        void reproducir(paso);
      } else if (!debe && corriendo) {
        corriendo = false;
        corrida++;
        pausarPuntos();
      }
    };
    const alternar = () => {
      quiere = !quiere;
      escenario.classList.toggle('is-paused', !quiere);
      if (!quiere) pausarPuntos();
      sincronizar();
    };
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        alternar();
      }
    };
    const alPulsarPunto = (e: Event) => {
      const punto = (e.target as HTMLElement).closest<HTMLElement>('.dot');
      if (!punto) return;
      paso = Number(punto.dataset.i);
      if (corriendo) void reproducir(paso);
      else {
        pintar(paso);
        void leyendaPaso(paso);
        marcarPuntos(paso, 0);
      }
    };

    escenario.addEventListener('click', alternar);
    escenario.addEventListener('keydown', alTeclear);
    q('dots').addEventListener('click', alPulsarPunto);
    document.addEventListener('visibilitychange', sincronizar);
    const observador = new ResizeObserver(() => {
      ajustar();
      sincronizar();
    });
    observador.observe(escenario);
    ajustar();

    // Con movimiento reducido arranca en pausa, ya en el capítulo del kardex.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      quiere = false;
      escenario.classList.add('is-paused');
      paso = 2;
      pintar(2);
      void leyendaPaso(2);
      marcarPuntos(2, 0);
    }
    sincronizar();

    return () => {
      corrida++;
      corriendo = false;
      temporizadores.forEach((t) => window.clearTimeout(t));
      temporizadores.clear();
      pausarPuntos();
      observador.disconnect();
      escenario.removeEventListener('click', alternar);
      escenario.removeEventListener('keydown', alTeclear);
      q('dots').removeEventListener('click', alPulsarPunto);
      document.removeEventListener('visibilitychange', sincronizar);
    };
  }, []);

  return (
    <section ref={raiz} className="demo-siger" aria-label="Demostración del sistema">
      <div className="cap">
        <div className="cap-txt" data-id="capTxt" aria-live="polite">
          <h2 data-id="capT">{PASOS[0].t}</h2>
          <p data-id="capD">{PASOS[0].d}</p>
        </div>
        <div className="dots" data-id="dots" role="group" aria-label="Pasos de la demostración">
          {PASOS.map((p, i) => (
            <button key={p.t} className="dot" type="button" data-i={i} aria-label={`Paso ${i + 1}: ${p.t}`}>
              <b>
                <span />
              </b>
            </button>
          ))}
        </div>
      </div>

      <div className="stage" data-id="stage" role="button" tabIndex={0} aria-label="Pausar o reanudar la demostración">
        <div className="paused">
          <PlayIcon aria-hidden="true" />
          En pausa · clic para continuar
        </div>
        <div className="mock loading" data-id="mock" aria-hidden="true">
          <div className="chrome">
            <span className="nav">
              <ChevronLeftIcon />
              <ChevronRightIcon />
            </span>
            <span className="url">
              <LockIcon />
              siger.app/<b data-id="urlPath">clientes</b>
            </span>
            <span className="w-10" />
          </div>
          <div className="app">
            <aside className="m-side">
              <div className="m-ws">
                <IconoSiger className="size-6" />
                <span>SIGER</span>
                <span className="ic-btn">
                  <PanelLeftCloseIcon />
                </span>
              </div>
              <div className="m-find">
                <div className="m-item">
                  <SearchIcon />
                  Buscar<span className="kbd">Ctrl K</span>
                </div>
              </div>
              <div className="m-nav">
                {MENU.map(([grupo, pantallas]) => (
                  <div key={grupo} className="m-sec">
                    <div className="m-grp">{grupo}</div>
                    {pantallas.map(([clave, titulo, Icono]) => (
                      <div key={clave} className="m-item" data-nav={clave}>
                        <Icono />
                        {titulo}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
              <div className="m-foot">
                <div className="m-tema">
                  <span className="t-claro">
                    <SunIcon />
                    Claro
                  </span>
                  <span className="t-oscuro">
                    <MoonIcon />
                    Oscuro
                  </span>
                  <span>
                    <MonitorIcon />
                    Sistema
                  </span>
                </div>
                <div className="m-user">
                  <span className="av">AQ</span>
                  <div>
                    Ana Quispe<small>Gerente</small>
                  </div>
                  <span className="ic-btn">
                    <LogOutIcon />
                  </span>
                </div>
              </div>
            </aside>

            <div className="m-main">
              <div className="m-bar">
                <span data-id="crumbG">Ventas</span>
                <ChevronRightIcon />
                <span data-id="crumb" aria-current="page">
                  Clientes
                </span>
                <span className="spacer" />
                <span className="ic-btn">
                  <SearchIcon />
                </span>
              </div>
              <div className="m-page">
                <div className="view" data-id="vOtra">
                  <div className="m-ph">
                    <span className="ic">
                      <UsersIcon />
                    </span>
                    <div>
                      <h3>Clientes</h3>
                    </div>
                    <div className="acts">
                      <span className="mb pri">
                        <PlusIcon />
                        Nuevo cliente
                      </span>
                    </div>
                  </div>
                  <div className="esq">
                    {[78, 62, 70, 54, 66, 58, 74].map((ancho, i) => (
                      <div key={i}>
                        <i style={{ width: `${ancho * 0.9}px` }} />
                        <i style={{ width: `${ancho * 1.6}px` }} />
                        <i style={{ width: `${ancho}px` }} />
                        <i style={{ width: `${ancho * 0.7}px` }} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="view" data-id="vInv" hidden>
                  <div className="m-ph">
                    <span className="ic">
                      <PackageIcon />
                    </span>
                    <div>
                      <h3>Inventario</h3>
                      <p>Existencias, categorías, alertas de stock y venta de repuestos.</p>
                    </div>
                    <div className="acts">
                      <span className="mb sec">
                        <PackageMinusIcon />
                        Registrar salida
                      </span>
                      <span className="mb pri">
                        <PlusIcon />
                        Nuevo producto
                      </span>
                    </div>
                  </div>
                  <div className="tabs">
                    <span className="tab on" data-id="tabProd">
                      Productos
                    </span>
                    <span className="tab">Categorías</span>
                    <span className="tab" data-id="tabAl">
                      Alertas de stock
                    </span>
                    <span className="tab">Venta de repuestos</span>
                  </div>

                  <div className="panel" data-id="pProd">
                    <h2>Existencias</h2>
                    <div className="tb">
                      <span className="fake-in" data-id="fIn">
                        <SearchIcon />
                        Nombre, código o código de barras
                      </span>
                      <span className="fake-sel">Todas las categorías</span>
                      <span className="mb pri">
                        <SearchIcon />
                        Buscar
                      </span>
                      <span className="mb sec">Limpiar</span>
                    </div>
                    <table className="mt">
                      <thead>
                        <tr>
                          <th>Código</th>
                          <th>Producto</th>
                          <th>Categoría</th>
                          <th className="num">Stock</th>
                          <th className="num">Mínimo</th>
                          <th className="num">Precio</th>
                          <th>Semáforo</th>
                          <th>Cód. barras</th>
                          <th className="act-h" />
                        </tr>
                      </thead>
                      <tbody data-id="rows">
                        {FILAS.map((f, i) => {
                          const primera = i === 0;
                          const [tono, texto] = SEMAFORO[f[8]];
                          return (
                            <tr key={f[0]} className="r" data-id={primera ? 'row0' : undefined}>
                              <td>{f[0]}</td>
                              <td className="name">
                                <span>{f[1]}</span>
                                <small>{f[2]}</small>
                              </td>
                              <td>{f[3]}</td>
                              <td className="num">
                                <strong className="v" data-id={primera ? 'rowStock' : undefined}>
                                  {f[4]}
                                </strong>
                              </td>
                              <td className="num">{f[5] ?? '—'}</td>
                              <td className="num">{dinero(f[6])}</td>
                              <td>
                                <span className={`tag ${tono}`} data-id={primera ? 'rowTag' : undefined}>
                                  <i />
                                  <span data-id={primera ? 'rowTagTxt' : undefined}>{texto}</span>
                                </span>
                              </td>
                              <td>{f[7] ?? '—'}</td>
                              <td className="act">
                                <span className="ic-btn" data-id={primera ? 'btn0' : undefined}>
                                  <MoreHorizontalIcon />
                                </span>
                                {primera && (
                                  <div className="menu" data-id="menu">
                                    <div className="mi" data-id="miKardex">
                                      <HistoryIcon />
                                      Ver kardex
                                    </div>
                                    <div className="mi" data-id="miEntrada">
                                      <PackagePlusIcon />
                                      Registrar entrada
                                    </div>
                                    <div className="mi">
                                      <PackageMinusIcon />
                                      Registrar salida
                                    </div>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="panel" data-id="pAl" hidden>
                    <div className="card">
                      <h2>Estado de stock</h2>
                      <div className="tb end">
                        <div className="fld">
                          <span>Nivel de stock</span>
                          <span className="fake-sel">Todos</span>
                        </div>
                        <span className="mb pri">
                          <SearchIcon />
                          Buscar
                        </span>
                        <span className="mb sec">Limpiar filtros</span>
                        <span className="mb sec">
                          <SettingsIcon />
                          Configurar umbral
                        </span>
                      </div>
                      <table className="mt">
                        <thead>
                          <tr>
                            <th>Producto</th>
                            <th className="num">Stock actual</th>
                            <th className="num">Umbral mínimo</th>
                            <th>Semáforo</th>
                            <th className="act-h" />
                          </tr>
                        </thead>
                        <tbody>
                          {ALERTAS.map((f) => (
                            <tr key={f[0]} className="a">
                              <td>
                                {f[0]} · {f[1]}
                              </td>
                              <td className="num">{f[4]}</td>
                              <td className="num">{f[5]}</td>
                              <td>
                                <span
                                  className={`tag ${SEMAFORO[f[8]][0]}`}
                                  data-id={ALERTAS.findIndex((x) => x[8] === f[8]) === ALERTAS.indexOf(f) ? `al-${f[8]}` : undefined}
                                >
                                  <i />
                                  {NIVEL_ALERTA[f[8]]}
                                </span>
                              </td>
                              <td className="act">
                                <span className="ic-btn">
                                  <MoreHorizontalIcon />
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="over">
            <div className="scrim" data-id="scrim" />

            <div className="m-cmdk" data-id="cmdk">
              <div className="in">
                <SearchIcon />
                <span data-id="typed" />
                <span className="caret" />
                <span className="ph" data-id="cmdkPh">
                  Buscar pantallas y acciones…
                </span>
              </div>
              <div className="lst">
                {PALETA.map(([grupo, items]) => (
                  <div key={grupo} data-g>
                    <div className="m-grp">{grupo}</div>
                    {items.map(([titulo, Icono]) => (
                      <div key={titulo} className="m-item" data-k={`${titulo} ${grupo}`.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()}>
                        <Icono />
                        {titulo}
                      </div>
                    ))}
                  </div>
                ))}
                <div data-g>
                  <div className="m-grp">Preferencias</div>
                  <div className="m-item" data-k="tema claro">
                    <SunIcon />
                    Tema claro
                  </div>
                  <div className="m-item" data-k="tema oscuro">
                    <MoonIcon />
                    Tema oscuro
                  </div>
                </div>
              </div>
            </div>

            <div className="dlg ext" data-id="dlgK">
              <div className="dlg-h">
                <span className="dlg-ic">
                  <HistoryIcon />
                </span>
                <div>
                  <div className="dlg-t">
                    <strong>Kardex de Pastillas de freno delanteras</strong>
                    <span className="tag t-red">
                      <i />
                      Stock 4 · Crítico
                    </span>
                  </div>
                  <p>Entradas y salidas del producto, con el saldo después de cada movimiento.</p>
                </div>
              </div>
              <div className="dlg-b">
                <dl>
                  <div>
                    <dt>Código</dt>
                    <dd>PRD-00001</dd>
                  </div>
                  <div>
                    <dt>Categoría</dt>
                    <dd>Frenos</dd>
                  </div>
                </dl>
                <table className="mt">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Movimiento</th>
                      <th className="num">Cantidad</th>
                      <th className="num">Saldo</th>
                      <th>Destino / referencia</th>
                      <th>Responsable</th>
                    </tr>
                  </thead>
                  <tbody>
                    {KARDEX.map((m) => (
                      <tr key={m[0]} className="a">
                        <td>{m[0]}</td>
                        <td>
                          <span className={`tag ${m[1] === 'Entrada' ? 't-green' : 't-blue'}`}>{m[1]}</span>
                        </td>
                        <td className="num">{m[2]}</td>
                        <td className="num">{m[3]}</td>
                        <td>{m[4]}</td>
                        <td>{m[5]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="dlg-f">
                <span className="mb sec">Cerrar</span>
              </div>
            </div>

            <div className="dlg" data-id="dlgE">
              <div className="dlg-h">
                <span className="dlg-ic">
                  <PackagePlusIcon />
                </span>
                <div>
                  <div className="dlg-t">
                    <strong>Entrada de producto al almacén</strong>
                  </div>
                </div>
              </div>
              <div className="dlg-b">
                <div className="sw">
                  <i />
                  Es producto nuevo
                </div>
                <div className="grid2">
                  <div className="fld">
                    <span>Producto</span>
                    <span className="fake-sel">PRD-00001 · Pastillas de freno delanteras (stock 4)</span>
                  </div>
                  <div className="fld">
                    <span>Cantidad ingresada</span>
                    <span className="fake-in" data-id="fCant">
                      <span data-id="typedQ" />
                      <span className="caret" />
                    </span>
                  </div>
                  <div className="fld">
                    <span>Referencia (proveedor, guía)</span>
                    <span className="fake-in">Guía F001-0915</span>
                  </div>
                </div>
              </div>
              <div className="dlg-f">
                <span className="mb sec">Cancelar</span>
                <span className="mb pri" data-id="btnGuardar">
                  <span className="mspin" data-id="bSpin" hidden />
                  <span data-id="bLabel">Registrar entrada</span>
                </span>
              </div>
            </div>

            <div className="keyhint" data-id="keyhint">
              <span className="kbd" data-id="kCtrl">
                Ctrl
              </span>
              <span className="kbd" data-id="kK">
                K
              </span>
              Buscar en todo SIGER
            </div>
            <div className="m-toast" data-id="toast">
              <CircleCheckIcon />
              Entrada registrada correctamente: Pastillas de freno delanteras queda con 16 unidades.
            </div>
          </div>
          <div className="cursor hide" data-id="cursor">
            <span className="ripple" />
            <svg width="22" height="24" viewBox="0 0 20 22">
              <path d="M3 2.5v15.2l4.1-3.7 2.6 6 2.9-1.3-2.6-5.9 5.6-.4z" fill="#191919" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
            <span className="note" data-id="note" />
          </div>
        </div>
      </div>
    </section>
  );
}

export const DemoSiger = memo(DemoSigerBase);
