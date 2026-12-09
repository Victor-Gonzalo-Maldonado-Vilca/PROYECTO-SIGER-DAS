import { create } from 'zustand';

export type Tema = 'claro' | 'oscuro' | 'sistema';

export const CLAVE_TEMA = 'siger-tema';
const TEMAS: readonly Tema[] = ['claro', 'oscuro', 'sistema'];
const CONSULTA_OSCURO = '(prefers-color-scheme: dark)';

export function leerTemaGuardado(): Tema {
  try {
    const guardado = localStorage.getItem(CLAVE_TEMA);
    return TEMAS.includes(guardado as Tema) ? (guardado as Tema) : 'sistema';
  } catch {
    return 'sistema';
  }
}

function pintar(oscuro: boolean) {
  const raiz = document.documentElement;
  raiz.classList.toggle('dark', oscuro);
  raiz.style.colorScheme = oscuro ? 'dark' : 'light';
}

// Un solo oyente del sistema operativo; solo pinta mientras el tema elegido sea "sistema".
let oyenteSistema: ((evento: { matches: boolean }) => void) | null = null;
let consultaActual: MediaQueryList | null = null;

function aplicarTema(tema: Tema) {
  const consulta = window.matchMedia(CONSULTA_OSCURO);
  if (consultaActual && oyenteSistema) consultaActual.removeEventListener('change', oyenteSistema);
  oyenteSistema = null;
  consultaActual = null;

  if (tema !== 'sistema') return pintar(tema === 'oscuro');
  pintar(consulta.matches);
  oyenteSistema = (evento) => pintar(evento.matches);
  consultaActual = consulta;
  consulta.addEventListener('change', oyenteSistema);
}

interface EstadoTema {
  tema: Tema;
  cambiarTema: (tema: Tema) => void;
}

export const useTema = create<EstadoTema>()((set) => ({
  tema: leerTemaGuardado(),
  cambiarTema: (tema) => {
    try {
      localStorage.setItem(CLAVE_TEMA, tema);
    } catch {
      // Sin almacenamiento (modo privado estricto) el tema dura solo la sesión.
    }
    aplicarTema(tema);
    set({ tema });
  },
}));

// Se llama una vez al arrancar la app para enganchar el oyente del sistema.
export function iniciarTema() {
  aplicarTema(useTema.getState().tema);
}
