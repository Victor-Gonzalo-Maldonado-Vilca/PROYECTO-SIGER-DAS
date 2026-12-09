import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// jsdom no trae estas APIs y los primitivos de Radix las llaman al abrir menús y selects.
class ObservadorTamano {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ObservadorTamano as unknown as typeof ResizeObserver;
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};

// Por defecto el sistema operativo está en claro; cada prueba puede reemplazarlo.
window.matchMedia ??= (consulta: string) =>
  ({
    matches: false,
    media: consulta,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }) as MediaQueryList;

afterEach(() => cleanup());
