import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DemoSiger } from '@/componentes/DemoSiger';

const matchMediaOriginal = window.matchMedia;

afterEach(() => {
  window.matchMedia = matchMediaOriginal;
  vi.useRealTimers();
});

describe('DemoSiger', () => {
  it('muestra el primer paso, 4 indicadores y el escenario pausable', () => {
    render(<DemoSiger />);
    expect(screen.getByText('Encuentra cualquier cosa en segundos')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Paso \d/ }).length).toBe(4);
    expect(screen.getByRole('button', { name: 'Pausar o reanudar la demostración' })).toBeTruthy();
    expect(screen.queryByText(/Vista de diseño/)).toBeNull();
  });

  it('el clic en el escenario alterna la pausa con su aviso', async () => {
    render(<DemoSiger />);
    const escenario = screen.getByRole('button', { name: 'Pausar o reanudar la demostración' });
    expect(escenario.classList.contains('is-paused')).toBe(false);
    await userEvent.click(escenario);
    expect(escenario.classList.contains('is-paused')).toBe(true);
    expect(screen.getByText('En pausa · clic para continuar')).toBeTruthy();
    escenario.focus();
    await userEvent.keyboard(' ');
    expect(escenario.classList.contains('is-paused')).toBe(false);
  });

  it('con movimiento reducido arranca en pausa en el capítulo del kardex', async () => {
    vi.useFakeTimers();
    window.matchMedia = ((consulta: string) => ({ matches: true, media: consulta, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    render(<DemoSiger />);
    const escenario = screen.getByRole('button', { name: 'Pausar o reanudar la demostración' });
    expect(escenario.classList.contains('is-paused')).toBe(true);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(screen.getByText('Cada movimiento, con nombre y fecha')).toBeTruthy();
  });
});
