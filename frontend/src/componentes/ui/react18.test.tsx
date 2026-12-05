// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { createRef, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from './alert-dialog';
import { Button } from './button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './dialog';
import { Input } from './input';
import { NativeSelect } from './native-select';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from './sheet';
import { SidebarMenuButton, SidebarProvider } from './sidebar';
import { Textarea } from './textarea';

beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({ addEventListener: vi.fn(), removeEventListener: vi.fn() });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const sinAvisos = (ui: ReactNode) => {
  const errores = vi.spyOn(console, 'error').mockImplementation(() => {});
  render(<>{ui}</>);
  expect(errores.mock.calls.map((c) => String(c[0]).slice(0, 80))).toEqual([]);
};

// React 18 no pasa `ref` como prop: sin forwardRef se rompen asChild y las animaciones de Radix.
describe('componentes base en React 18', () => {
  it('entregan el ref al elemento del DOM', () => {
    const boton = createRef<HTMLButtonElement>();
    const entrada = createRef<HTMLInputElement>();
    const texto = createRef<HTMLTextAreaElement>();
    const lista = createRef<HTMLSelectElement>();
    sinAvisos(
      <>
        <Button ref={boton}>x</Button>
        <Input ref={entrada} />
        <Textarea ref={texto} />
        <NativeSelect ref={lista} />
      </>,
    );
    expect([boton, entrada, texto, lista].map((r) => r.current?.tagName)).toEqual(['BUTTON', 'INPUT', 'TEXTAREA', 'SELECT']);
  });

  // Sin data-slot, estilos.css heredado pintaría el botón de cerrar como un botón primario.
  it('el botón de cerrar de Sheet queda fuera de los estilos heredados', () => {
    render(<Sheet open><SheetContent><SheetTitle>t</SheetTitle><SheetDescription>d</SheetDescription></SheetContent></Sheet>);
    expect(screen.getByRole('button', { name: 'Cerrar' }).getAttribute('data-slot')).toBe('sheet-close');
  });

  it.each([
    ['Dialog', <Dialog open><DialogContent><DialogTitle>t</DialogTitle><DialogDescription>d</DialogDescription></DialogContent></Dialog>],
    ['AlertDialog', <AlertDialog open><AlertDialogContent><AlertDialogTitle>t</AlertDialogTitle><AlertDialogDescription>d</AlertDialogDescription></AlertDialogContent></AlertDialog>],
    ['Sheet', <Sheet open><SheetContent><SheetTitle>t</SheetTitle><SheetDescription>d</SheetDescription></SheetContent></Sheet>],
    ['SidebarMenuButton con tooltip', <SidebarProvider><SidebarMenuButton tooltip="Inventario">i</SidebarMenuButton></SidebarProvider>],
  ])('%s se renderiza sin avisos', (_nombre, ui) => {
    sinAvisos(ui);
  });
});
