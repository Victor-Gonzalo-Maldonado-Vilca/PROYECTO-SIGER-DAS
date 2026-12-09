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

  it('recorre los capítulos sin colgarse: del 1 pasa al 2 y del 2 al 3', async () => {
    vi.useFakeTimers();
    // jsdom no mide; con tamaño el escenario se considera visible y la demo corre.
    const ancho = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1200);
    const alto = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(760);
    window.dispatchEvent(new Event('resize'));
    render(<DemoSiger />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4500);
    });
    expect(screen.getByText('Sabe qué reponer antes de que falte')).toBeTruthy();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(8500);
    });
    expect(screen.getByText('Cada movimiento, con nombre y fecha')).toBeTruthy();
    ancho.mockRestore();
    alto.mockRestore();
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

  it('reproduce la interfaz actual: menú por áreas, inventario con sus pestañas y columnas', () => {
    const { container } = render(<DemoSiger />);
    const texto = container.querySelector('[data-id="mock"]')?.textContent ?? '';
    ['Datos fiscales', 'Vincular comprobante', 'Estadísticas de ventas', 'Personal y seguridad', 'Registrar salida', 'Nuevo producto'].forEach((t) => expect(texto).toContain(t));
    ['Productos', 'Categorías', 'Alertas de stock', 'Venta de repuestos', 'Cód. barras', 'Semáforo', 'Ver kardex', 'Registrar entrada'].forEach((t) => expect(texto).toContain(t));
    ['Favoritos', 'Exportar', 'Ubicación', 'Por reponer'].forEach((t) => expect(texto).not.toContain(t));
    expect(container.querySelector('[data-nav="inicio"]')).toBeNull();
  });
});
