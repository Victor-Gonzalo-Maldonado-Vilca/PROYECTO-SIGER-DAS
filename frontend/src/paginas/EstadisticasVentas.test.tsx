import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import EstadisticasVentas from './EstadisticasVentas';

vi.mock('../api/cliente', async (original) => ({
  ...(await original<typeof import('../api/cliente')>()),
  api: { get: vi.fn().mockResolvedValue({ data: [] }), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <EstadisticasVentas />
    </QueryClientProvider>,
  );

describe('EstadisticasVentas: encabezado y controles', () => {
  afterEach(cleanup);

  it('muestra el título como h1 y conserva el control principal', async () => {
    montar();

    const titulo = await screen.findByRole('heading', { level: 1 });
    expect(titulo.textContent).toBe('Estadísticas de ventas');
    expect(screen.getAllByRole('button', { name: 'Generar Estadística' }).length).toBeGreaterThan(0);
  });

  it('el encabezado va en la tipografía del sistema, sin clases heredadas', async () => {
    const { container } = montar();
    await screen.findByRole('heading', { level: 1 });

    expect(container.querySelector('.encabezado, .tarjeta, .busqueda') === null).toBe(true);
  });
});

describe('EstadisticasVentas: gráfico del ranking', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('el top de modelos es un gráfico de barras de shadcn, sin barras de proporción', async () => {
    const { api } = await import('../api/cliente');
    vi.mocked(api.get).mockImplementation(async (ruta: string) => ({
      data:
        ruta === '/estadisticas/modelos-motos'
          ? { modelos: [{ marca: 'Honda', modelo: 'XR150', tipoVehiculo: 'MOTO', unidades: 7, monto: 52500 }] }
          : [],
    }));
    const { default: userEvent } = await import('@testing-library/user-event');
    const usuario = userEvent.setup();
    const { container } = montar();

    await screen.findByRole('heading', { level: 1 });
    await usuario.click(screen.getAllByRole('button', { name: 'Generar Estadística' })[0]);

    expect(await screen.findByRole('img', { name: /Top de modelos por unidades/ })).toBeTruthy();
    expect(container.querySelector('[data-slot="chart"]')).toBeTruthy();
    expect(screen.queryAllByRole('meter')).toHaveLength(0);
  });
});
