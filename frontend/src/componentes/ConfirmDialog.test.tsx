// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';

afterEach(cleanup);

const dialogo = (extra: { ocupado?: boolean; alConfirmar?: () => void; alCancelar?: () => void }) => (
  <ConfirmDialog
    abierto
    titulo="Eliminar proveedor"
    descripcion="No se puede deshacer."
    textoConfirmar="Eliminar"
    textoOcupado="Eliminando…"
    alConfirmar={vi.fn()}
    alCancelar={vi.fn()}
    {...extra}
  />
);

describe('ConfirmDialog', () => {
  it('confirma sin cerrarse solo y cancela con el botón', () => {
    const alConfirmar = vi.fn();
    const alCancelar = vi.fn();
    render(dialogo({ alConfirmar, alCancelar }));
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(alConfirmar).toHaveBeenCalledOnce();
    expect(alCancelar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(alCancelar).toHaveBeenCalledOnce();
  });

  it('al cerrarse devuelve el foco a quien lo abrió', async () => {
    const pantalla = (abierto: boolean) => (
      <>
        <button type="button">Abrir</button>
        {abierto && dialogo({})}
      </>
    );
    const { rerender } = render(pantalla(false));
    const abridor = screen.getByRole('button', { name: 'Abrir' });
    abridor.focus();
    rerender(pantalla(true));
    expect(document.activeElement?.textContent).toBe('Cancelar');
    rerender(pantalla(false));
    await waitFor(() => expect(document.activeElement).toBe(abridor));
  });

  it('mientras guarda deshabilita los botones y cambia el texto', () => {
    render(dialogo({ ocupado: true }));
    expect((screen.getByRole('button', { name: 'Eliminando…' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Cancelar' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
