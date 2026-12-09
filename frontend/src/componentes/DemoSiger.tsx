import {
  ArrowDownToLineIcon,
  ArrowUpFromLineIcon,
  BanknoteIcon,
  BikeIcon,
  ChartColumnIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleCheckIcon,
  CirclePlusIcon,
  ClipboardCheckIcon,
  DownloadIcon,
  EllipsisIcon,
  FileTextIcon,
  HistoryIcon,
  HouseIcon,
  LockIcon,
  MinusIcon,
  PackageIcon,
  PlayIcon,
  PlusIcon,
  ReceiptIcon,
  SearchIcon,
  StarIcon,
  Table2Icon,
  TriangleAlertIcon,
  TruckIcon,
  UsersIcon,
  WalletIcon,
  WrenchIcon,
  XIcon,
} from 'lucide-react';
import { memo, useEffect, useRef } from 'react';
import { IconoSiger } from '@/componentes/IconoSiger';
import './demo-siger.css';

// [código, repuesto, detalle, categoría, ubicación, mínimo, stock, precio]
type Fila = readonly [string, string, string, string, string, number, number, number];

const FILAS: readonly Fila[] = [
  ['REP-0142', 'Pastillas de freno delanteras', 'Honda CB190R', 'Frenos', 'A-12', 6, 4, 68],
  ['REP-0087', 'Cadena de transmisión 428H', 'Universal', 'Transmisión', 'B-03', 8, 22, 95],
  ['REP-0213', 'Filtro de aceite', 'Bajaj Pulsar NS200', 'Motor', 'A-04', 10, 0, 24.5],
  ['REP-0031', 'Bujía NGK CR8E', 'Universal', 'Eléctrico', 'C-21', 20, 56, 18],
  ['REP-0175', 'Llanta Pirelli 100/90-17', 'Trasera', 'Llantas', 'D-01', 4, 8, 289.9],
  ['REP-0198', 'Kit de embrague', 'Yamaha FZ25', 'Transmisión', 'B-07', 5, 3, 342],
  ['REP-0056', 'Aceite Motul 5100 10W-40', '1 L', 'Lubricantes', 'E-02', 24, 48, 52],
  ['REP-0120', 'Batería Yuasa YTX7L-BS', '12 V', 'Eléctrico', 'C-05', 4, 9, 265],
  ['REP-0164', 'Manija de embrague', 'Honda XR150L', 'Controles', 'A-18', 6, 14, 22],
  ['REP-0209', 'Retén de horquilla', '31 × 43 × 10.3', 'Suspensión', 'B-15', 6, 12, 35],
];

const PASOS = [
  { t: 'Encuentra cualquier cosa en segundos', d: 'Pulsa Ctrl K, escribe y llega a cualquier pantalla sin tocar el menú.', ms: 3800 },
  { t: 'Sabe qué reponer antes de que falte', d: 'Los repuestos bajo el mínimo se separan solos en una pestaña.', ms: 3200 },
  { t: 'Cada movimiento, con nombre y fecha', d: 'El kardex muestra quién movió el stock, cuándo y por qué.', ms: 3200 },
  { t: 'El stock al día, sin hojas de cálculo', d: 'Registras un ingreso y el inventario se actualiza al instante.', ms: 4600 },
] as const;

// Hasta que el texto nuevo terminó de entrar (150 ms de salida + 300 ms de entrada + 100 ms de la descripción).
const LAND = 560;
const CORTE = Symbol('corte');

const dinero = (n: number) => 'S/ ' + n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const etiquetaStock = (stock: number, minimo: number) =>
  stock === 0 ? (['t-red', 'Agotado'] as const) : stock < minimo ? (['t-yellow', 'Stock bajo'] as const) : (['t-green', 'Disponible'] as const);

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
    const filas = qa('[data-id="rows"] .r');
    const puntos = qa('.dot');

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
    };
    const decir = (texto: string) => {
      if (texto) {
        nota.textContent = texto;
        nota.classList.add('on');
      } else nota.classList.remove('on');
    };
    const botonIngreso = (estado: 'normal' | 'cargando' | 'listo') => {
      q('bPlus').hidden = estado !== 'normal';
      q('bSpin').hidden = estado !== 'cargando';
      q('bCheck').hidden = estado !== 'listo';
      q('bLabel').textContent = { normal: 'Registrar ingreso', cargando: 'Registrando…', listo: 'Registrado' }[estado];
    };
    const etiquetar = (tono: string, texto: string) => {
      q('rowTag').className = `tag ${tono}`;
      q('rowTagTxt').textContent = texto;
    };

    // Coloca el cursor del capítulo n sin transición.
    const colocarCursor = (n: number) => {
      if (n === 1) moverA(el.querySelector<HTMLElement>('.fake-in') as HTMLElement, 60);
      if (n === 2) moverA(q('tabLow'));
      if (n === 3) moverA(q('row0').querySelector<HTMLElement>('.name') as HTMLElement, -60);
    };

    // Pinta el estado del inicio del capítulo n, sin transiciones.
    const pintar = (n: number) => {
      mock.classList.add('instant');
      const inv = n >= 1;
      q('vHome').hidden = inv;
      q('vHome').classList.remove('off');
      q('vInv').hidden = !inv;
      mock.classList.toggle('loading', !inv);
      qa('.m-side [data-nav]').forEach((e) => e.toggleAttribute('aria-current', e.dataset.nav === (inv ? 'inv' : 'home')));
      q('crumb').textContent = inv ? 'Inventario' : 'Inicio';
      q('urlPath').textContent = inv ? 'inventario' : 'inicio';
      filas.forEach((f) => {
        f.classList.toggle('gone', n >= 2 && !f.dataset.low);
        f.classList.remove('hover', 'sel');
      });
      q('tabAll').classList.toggle('on', n < 2);
      q('tabLow').classList.toggle('on', n >= 2);
      q('tabLow').classList.remove('hover');
      q('count').textContent = n >= 2 ? '3 de 10 repuestos' : '10 repuestos';
      q('lowCount').textContent = '3';
      q('row0').classList.toggle('sel', n >= 3);
      q('sheet').classList.toggle('on', n >= 3);
      q('scrim').classList.toggle('on', n >= 3);
      q('rowStock').textContent = '4';
      q('shStock').textContent = '4';
      etiquetar('t-yellow', 'Stock bajo');
      q('kxNew').classList.add('hide');
      q('kxNew').classList.remove('settle');
      botonIngreso('normal');
      q('toast').classList.remove('on');
      q('cmdk').hidden = true;
      q('keyhint').classList.remove('on');
      q('typed').textContent = '';
      q('cmdkPh').hidden = false;
      qa('[data-id="cmdk"] [data-k]').forEach((e) => {
        e.hidden = false;
        e.removeAttribute('aria-selected');
      });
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
            q('cmdk').hidden = false;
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
            }
            await w(450);
            q('kEnter').classList.add('hit');
            await w(140);
            q('kEnter').classList.remove('hit');
            q('cmdk').hidden = true;
            q('vHome').classList.add('off');
            await w(180);
            q('vHome').hidden = true;
            q('vInv').hidden = false;
            q('crumb').textContent = 'Inventario';
            q('urlPath').textContent = 'inventario';
            qa('.m-side [data-nav]').forEach((e) => e.toggleAttribute('aria-current', e.dataset.nav === 'inv'));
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
            decir('Ver lo que hay que reponer');
            await w(860);
            q('tabLow').classList.add('hover');
            await w(160);
            await clic();
            decir('');
            q('tabLow').classList.remove('hover');
            q('tabAll').classList.remove('on');
            q('tabLow').classList.add('on');
            filas.forEach((f) => {
              if (!f.dataset.low) f.classList.add('gone');
            });
            q('count').textContent = '3 de 10 repuestos';
          }
          if (paso === 2) {
            await w(LAND);
            colocarCursor(3);
            decir('Abrir el kardex');
            await w(860);
            q('row0').classList.add('hover');
            await w(240);
            await clic();
            decir('');
            q('row0').classList.remove('hover');
            q('row0').classList.add('sel');
            q('scrim').classList.add('on');
            q('sheet').classList.add('on');
          }
          if (paso === 3) {
            await w(LAND);
            const boton = q('btnIngreso');
            moverA(boton, -20);
            decir('Registrar 12 unidades');
            await w(900);
            await clic(boton);
            decir('');
            botonIngreso('cargando');
            await w(650);
            botonIngreso('listo');
            const nuevo = q('kxNew');
            nuevo.classList.remove('hide');
            const rebote = (e: HTMLElement) => {
              e.classList.remove('bump');
              void e.offsetWidth;
              e.classList.add('bump');
            };
            q('shStock').textContent = '16';
            rebote(q('shStock'));
            q('rowStock').textContent = '16';
            rebote(q('rowStock'));
            etiquetar('t-green', 'Disponible');
            q('lowCount').textContent = '2';
            q('toast').classList.add('on');
            await w(400);
            nuevo.classList.add('settle');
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
              siger.app/<b data-id="urlPath">inicio</b>
            </span>
            <span className="w-10" />
          </div>
          <div className="app">
            <aside className="m-side">
              <div className="m-ws">
                <IconoSiger className="size-7" />
                <div>
                  SIGER<small>Moto Rider Arequipa</small>
                </div>
              </div>
              <div className="m-item">
                <SearchIcon />
                Buscar<span className="kbd">Ctrl K</span>
              </div>
              <div className="m-item" data-nav="home" aria-current="page">
                <HouseIcon />
                Inicio
              </div>
              <div className="m-grp">Favoritos</div>
              <div className="m-item" data-nav="inv">
                <PackageIcon />
                Inventario
              </div>
              <div className="m-item">
                <WrenchIcon />
                Órdenes de servicio
              </div>
              <div className="m-grp">Ventas</div>
              <div className="m-item">
                <BikeIcon />
                Venta de motos
              </div>
              <div className="m-item">
                <FileTextIcon />
                Proformas
              </div>
              <div className="m-item">
                <UsersIcon />
                Clientes
              </div>
              <div className="m-item">
                <ReceiptIcon />
                Comprobantes
              </div>
              <div className="m-grp">Taller e inventario</div>
              <div className="m-item">
                <ClipboardCheckIcon />
                Conformidad de servicio
              </div>
              <div className="m-item">
                <TriangleAlertIcon />
                Alertas de stock
              </div>
              <div className="m-item">
                <TruckIcon />
                Proveedores
              </div>
              <div className="m-grp">Finanzas</div>
              <div className="m-item">
                <WalletIcon />
                Gastos operativos
              </div>
              <div className="m-item">
                <BanknoteIcon />
                Ingresos
              </div>
              <div className="m-item">
                <ChartColumnIcon />
                Reportes financieros
              </div>
              <div className="m-user">
                <span className="av">AQ</span>
                <div>
                  Ana Quispe<small>Gerente</small>
                </div>
              </div>
            </aside>

            <div className="m-main">
              <div className="m-bar">
                <span>SIGER</span>
                <ChevronRightIcon />
                <span data-id="crumb" aria-current="page">
                  Inicio
                </span>
                <span className="spacer" />
                <span className="ic">
                  <StarIcon />
                </span>
                <span className="ic">
                  <EllipsisIcon />
                </span>
              </div>
              <div className="m-page">
                <div className="view" data-id="vHome">
                  <div className="m-ph">
                    <span className="ic">
                      <HouseIcon />
                    </span>
                    <div>
                      <h3>Buenos días, Ana</h3>
                      <p>Lunes 8 de diciembre · Esto es lo que pasa hoy en el taller y la tienda.</p>
                    </div>
                    <div className="acts">
                      <span className="mb sec">
                        <FileTextIcon />
                        Nueva proforma
                      </span>
                      <span className="mb pri">
                        <PlusIcon />
                        Nueva orden
                      </span>
                    </div>
                  </div>
                  <div className="stats">
                    <div className="stat">
                      <span>Ventas del mes</span>
                      <strong>S/ 48 320.00</strong>
                      <em>+12% frente a noviembre</em>
                    </div>
                    <div className="stat">
                      <span>Órdenes abiertas</span>
                      <strong>14</strong>
                      <em className="mut">5 listas para entregar</em>
                    </div>
                    <div className="stat">
                      <span>Comprobantes pendientes</span>
                      <strong>2</strong>
                      <em className="mut">Reintento automático a SUNAT</em>
                    </div>
                    <div className="stat">
                      <span>Repuestos por reponer</span>
                      <strong>3</strong>
                      <em className="warn">Revisar esta semana</em>
                    </div>
                  </div>
                  <div className="cols">
                    <div className="box">
                      <h4>Órdenes de hoy</h4>
                      <div className="list">
                        <div>
                          <span className="mono">OS-0321</span>
                          <span className="t">
                            Mantenimiento 10 000 km<small>Honda CB190R · Luis Mamani</small>
                          </span>
                          <span className="av sm b">JC</span>
                          <span className="tag t-blue">
                            <i />
                            En proceso
                          </span>
                        </div>
                        <div>
                          <span className="mono">OS-0320</span>
                          <span className="t">
                            Cambio de kit de arrastre<small>Bajaj Pulsar NS200 · Rosa Huamán</small>
                          </span>
                          <span className="av sm p">MT</span>
                          <span className="tag t-green">
                            <i />
                            Lista
                          </span>
                        </div>
                        <div>
                          <span className="mono">OS-0319</span>
                          <span className="t">
                            Afinamiento y cambio de bujía<small>Yamaha YBR125 · Pedro Ccori</small>
                          </span>
                          <span className="av sm b">JC</span>
                          <span className="tag t-blue">
                            <i />
                            En proceso
                          </span>
                        </div>
                        <div>
                          <span className="mono">OS-0318</span>
                          <span className="t">
                            Revisión de frenos<small>Yamaha FZ25 · Carla Pinto</small>
                          </span>
                          <span className="av sm g">RV</span>
                          <span className="tag t-gray">
                            <i />
                            Recibida
                          </span>
                        </div>
                        <div>
                          <span className="mono">OS-0317</span>
                          <span className="t">
                            Cambio de llanta trasera<small>Honda XR150L · Jorge Apaza</small>
                          </span>
                          <span className="av sm p">MT</span>
                          <span className="tag t-purple">
                            <i />
                            Esperando repuesto
                          </span>
                        </div>
                        <div>
                          <span className="mono">OS-0316</span>
                          <span className="t">
                            Diagnóstico eléctrico<small>TVS Apache RTR 200 · Lucía Flores</small>
                          </span>
                          <span className="av sm g">RV</span>
                          <span className="tag t-green">
                            <i />
                            Lista
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="box">
                      <h4>Ventas de la semana</h4>
                      <div className="week">
                        <header>
                          <span>Del 2 al 8 de diciembre</span>
                          <strong>S/ 11 840.00</strong>
                        </header>
                        <div className="bars">
                          {[
                            ['Mar', 46],
                            ['Mié', 62],
                            ['Jue', 38],
                            ['Vie', 84],
                            ['Sáb', 100],
                            ['Dom', 18],
                            ['Lun', 30],
                          ].map(([dia, alto]) => (
                            <div key={dia} className={dia === 'Lun' ? 'today' : undefined}>
                              <i style={{ height: `${alto}%` }} />
                              <span>{dia}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <h4>Por reponer</h4>
                      <div className="list">
                        <div>
                          <span className="t">
                            Filtro de aceite<small>A-04</small>
                          </span>
                          <span className="tag t-red">
                            <i />
                            Agotado
                          </span>
                        </div>
                        <div>
                          <span className="t">
                            Kit de embrague<small>B-07</small>
                          </span>
                          <span className="tag t-yellow">
                            <i />3 de 5
                          </span>
                        </div>
                        <div>
                          <span className="t">
                            Pastillas de freno delanteras<small>A-12</small>
                          </span>
                          <span className="tag t-yellow">
                            <i />4 de 6
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="view" data-id="vInv" hidden>
                  <div className="m-ph">
                    <span className="ic">
                      <PackageIcon />
                    </span>
                    <div>
                      <h3>Inventario</h3>
                      <p>Repuestos, stock y movimientos del almacén.</p>
                    </div>
                    <div className="acts">
                      <span className="mb sec">
                        <DownloadIcon />
                        Exportar
                      </span>
                      <span className="mb pri">
                        <PlusIcon />
                        Nuevo repuesto
                      </span>
                    </div>
                  </div>
                  <div className="tabs">
                    <span className="tab on" data-id="tabAll">
                      <Table2Icon />
                      Todos <span className="badge">10</span>
                    </span>
                    <span className="tab" data-id="tabLow">
                      <TriangleAlertIcon />
                      Por reponer{' '}
                      <span className="badge" data-id="lowCount">
                        3
                      </span>
                    </span>
                    <span className="tab">
                      <HistoryIcon />
                      Movimientos
                    </span>
                  </div>
                  <div className="tb">
                    <span className="fake-in">
                      <SearchIcon />
                      Buscar por nombre o código
                    </span>
                    <span className="chip">
                      <CirclePlusIcon />
                      Categoría
                    </span>
                    <span className="chip">
                      <CirclePlusIcon />
                      Proveedor
                    </span>
                    <span className="count" data-id="count">
                      10 repuestos
                    </span>
                  </div>
                  <table className="mt">
                    <thead>
                      <tr>
                        <th>Código</th>
                        <th>Repuesto</th>
                        <th>Categoría</th>
                        <th>Ubicación</th>
                        <th className="num">Mínimo</th>
                        <th className="num">Stock</th>
                        <th className="num">Precio</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody data-id="rows">
                      {FILAS.map((f, i) => {
                        const [tono, texto] = etiquetaStock(f[6], f[5]);
                        const primera = i === 0;
                        return (
                          <tr
                            key={f[0]}
                            className="r"
                            data-low={f[6] < f[5] ? '1' : undefined}
                            data-id={primera ? 'row0' : undefined}
                          >
                            <td className="mono">{f[0]}</td>
                            <td className="name">
                              {f[1]}
                              <small>{f[2]}</small>
                            </td>
                            <td>{f[3]}</td>
                            <td className="mono">{f[4]}</td>
                            <td className="num">{f[5]}</td>
                            <td className="num">
                              <span className="v" data-id={primera ? 'rowStock' : undefined}>
                                {f[6]}
                              </span>
                            </td>
                            <td className="num">{dinero(f[7])}</td>
                            <td>
                              <span className={`tag ${tono}`} data-id={primera ? 'rowTag' : undefined}>
                                <i />
                                <span data-id={primera ? 'rowTagTxt' : undefined}>{texto}</span>
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="scrim" data-id="scrim" />
              <div className="sheet" data-id="sheet">
                <div className="sh-h">
                  <span className="mono">REP-0142 · Frenos · Ubicación A-12</span>
                  <strong>Pastillas de freno delanteras</strong>
                  <XIcon className="x" />
                  <div className="sh-acts">
                    <span className="mb pri sm" data-id="btnIngreso">
                      <span className="contents" data-id="bPlus">
                        <PlusIcon />
                      </span>
                      <span className="mspin" data-id="bSpin" hidden />
                      <span className="contents" data-id="bCheck" hidden>
                        <CheckIcon />
                      </span>
                      <span data-id="bLabel">Registrar ingreso</span>
                    </span>
                    <span className="mb sec sm">
                      <MinusIcon />
                      Registrar salida
                    </span>
                  </div>
                </div>
                <div className="sh-stats">
                  <div>
                    <span>Stock actual</span>
                    <strong data-id="shStock">4</strong>
                  </div>
                  <div>
                    <span>Mínimo</span>
                    <strong>6</strong>
                  </div>
                  <div>
                    <span>Costo promedio</span>
                    <strong>S/ 41.20</strong>
                  </div>
                </div>
                <div className="sh-t">Kardex · últimos movimientos</div>
                <div className="kx new hide" data-id="kxNew">
                  <span className="k-ic in-ic">
                    <ArrowDownToLineIcon />
                  </span>
                  <div>
                    Ingreso · Compra F001-0915<small>Hoy, 10:24 · Ana Quispe</small>
                  </div>
                  <b>+12</b>
                </div>
                <div className="kx">
                  <span className="k-ic out-ic">
                    <ArrowUpFromLineIcon />
                  </span>
                  <div>
                    Salida · Orden OS-0318<small>06 dic, 16:10 · Taller</small>
                  </div>
                  <b>−2</b>
                </div>
                <div className="kx">
                  <span className="k-ic out-ic">
                    <ArrowUpFromLineIcon />
                  </span>
                  <div>
                    Venta de mostrador B001-2290<small>04 dic, 11:42 · Caja</small>
                  </div>
                  <b>−4</b>
                </div>
                <div className="kx">
                  <span className="k-ic in-ic">
                    <ArrowDownToLineIcon />
                  </span>
                  <div>
                    Ingreso · Compra F001-0842<small>02 dic, 09:05 · Ana Quispe</small>
                  </div>
                  <b>+10</b>
                </div>
                <div className="kx">
                  <span className="k-ic out-ic">
                    <ArrowUpFromLineIcon />
                  </span>
                  <div>
                    Salida · Orden OS-0302<small>28 nov, 15:30 · Taller</small>
                  </div>
                  <b>−2</b>
                </div>
              </div>

              <div className="m-cmdk" data-id="cmdk" hidden>
                <div className="in">
                  <SearchIcon />
                  <span data-id="typed" />
                  <span className="caret" />
                  <span className="ph" data-id="cmdkPh">
                    Buscar pantallas, repuestos, clientes…
                  </span>
                </div>
                <div className="lst">
                  <div className="m-grp">Pantallas</div>
                  <div className="m-item" data-k="inventario">
                    <PackageIcon />
                    Inventario
                  </div>
                  <div className="m-item" data-k="alertas de stock">
                    <TriangleAlertIcon />
                    Alertas de stock
                  </div>
                  <div className="m-item" data-k="ordenes de servicio">
                    <WrenchIcon />
                    Órdenes de servicio
                  </div>
                  <div className="m-item" data-k="clientes">
                    <UsersIcon />
                    Clientes
                  </div>
                  <div className="m-item" data-k="ingresos">
                    <BanknoteIcon />
                    Ingresos
                  </div>
                </div>
                <div className="ft">
                  <span>
                    <span className="kbd">↑</span>
                    <span className="kbd">↓</span>Navegar
                  </span>
                  <span>
                    <span className="kbd" data-id="kEnter">
                      Enter
                    </span>
                    Abrir
                  </span>
                  <span>
                    <span className="kbd">Esc</span>Cerrar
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
                <div>
                  <strong>Ingreso registrado</strong>
                  <p>+12 unidades de Pastillas de freno delanteras.</p>
                </div>
              </div>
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
