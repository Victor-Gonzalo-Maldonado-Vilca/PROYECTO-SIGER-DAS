import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CLAVE_TEMA, leerTemaGuardado, useTema } from './tema';

// S3: claro, oscuro y sistema (por defecto); la clase .dark en <html> activa el oscuro.

type Oyente = (evento: { matches: boolean }) => void;

function simularSistema(oscuro: boolean) {
  const oyentes: Oyente[] = [];
  const consulta = {
    matches: oscuro,
    addEventListener: (_: string, oyente: Oyente) => oyentes.push(oyente),
    removeEventListener: () => {},
  };
  vi.spyOn(window, 'matchMedia').mockReturnValue(consulta as unknown as MediaQueryList);
  return (nuevo: boolean) => {
    consulta.matches = nuevo;
    oyentes.forEach((oyente) => oyente({ matches: nuevo }));
  };
}

const html = () => document.documentElement;

describe('tema', () => {
  beforeEach(() => {
    localStorage.clear();
    html().classList.remove('dark');
  });
  afterEach(() => vi.restoreAllMocks());

  it('usa el tema del sistema cuando no hay nada guardado', () => {
    expect(leerTemaGuardado()).toBe('sistema');
  });

  it('ignora un valor guardado que no es un tema', () => {
    localStorage.setItem(CLAVE_TEMA, 'azul');
    expect(leerTemaGuardado()).toBe('sistema');
  });

  it('activa el oscuro, lo guarda y lo quita al volver a claro', () => {
    simularSistema(false);
    useTema.getState().cambiarTema('oscuro');
    expect(html().classList.contains('dark')).toBe(true);
    expect(html().style.colorScheme).toBe('dark');
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('oscuro');

    useTema.getState().cambiarTema('claro');
    expect(html().classList.contains('dark')).toBe(false);
    expect(useTema.getState().tema).toBe('claro');
  });

  it('en sistema sigue al sistema operativo, también cuando cambia', () => {
    const cambiarSistema = simularSistema(true);
    useTema.getState().cambiarTema('sistema');
    expect(html().classList.contains('dark')).toBe(true);

    cambiarSistema(false);
    expect(html().classList.contains('dark')).toBe(false);
  });

  it('con un tema fijo no reacciona al sistema operativo', () => {
    const cambiarSistema = simularSistema(false);
    useTema.getState().cambiarTema('claro');
    cambiarSistema(true);
    expect(html().classList.contains('dark')).toBe(false);
  });
});
