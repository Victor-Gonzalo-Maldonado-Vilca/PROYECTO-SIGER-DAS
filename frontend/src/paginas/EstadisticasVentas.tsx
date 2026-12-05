import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { periodoActual, type TipoPeriodo } from '../componentes/periodo';
import ProductosMasVendidos from '../componentes/ProductosMasVendidos';
import type { ModelosVendidos } from '../tipos';

// MOD-09 ILA-0065: SEL-35, INP-80, INP-81, BTN-81, BTN-82, TBL-43 y GRF-03.

const inicial = () => ({ tipo: 'MENSUAL' as TipoPeriodo, vehiculo: 'TODOS', ...periodoActual('MENSUAL') });

const ETIQUETA_VEHICULO = { MOTO: 'Moto', MOTOCARGUERO: 'Motocarguero' };

export default function EstadisticasVentas() {
  const [filtro, setFiltro] = useState(inicial);
  const consultar = useMutation({
    mutationFn: async ({ desde, hasta, vehiculo }: typeof filtro) =>
      (await api.get<ModelosVendidos>('/estadisticas/modelos-motos', { params: { desde, hasta, tipo: vehiculo } })).data,
  });
  const resultado = consultar.data;
  const maximo = resultado?.modelos[0]?.unidades ?? 0;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    consultar.mutate(filtro);
  };

  return (
    <section>
      <div className="encabezado">
        <h2>Estadísticas de ventas</h2>
      </div>

      <div className="tarjeta">
        <h3>
          Modelos con mayor salida <span className="sutil">ILA-0065</span>
        </h3>
        <p className="banner">
          Ranking de motos vendidas en el período, de mayor a menor número de unidades. Elija el rango y el tipo de
          vehículo.
        </p>
        <form className="busqueda" onSubmit={enviar} noValidate>
          <select
            aria-label="Tipo de período"
            value={filtro.tipo}
            onChange={(e) => {
              const tipo = e.target.value as TipoPeriodo;
              setFiltro({ ...filtro, tipo, ...periodoActual(tipo) });
            }}
          >
            <option value="SEMANAL">Semanal</option>
            <option value="MENSUAL">Mensual</option>
          </select>
          <input
            type="date"
            aria-label="Fecha de inicio"
            value={filtro.desde}
            onChange={(e) => setFiltro({ ...filtro, desde: e.target.value })}
          />
          <input
            type="date"
            aria-label="Fecha de fin"
            value={filtro.hasta}
            onChange={(e) => setFiltro({ ...filtro, hasta: e.target.value })}
          />
          <select
            aria-label="Tipo de vehículo"
            value={filtro.vehiculo}
            onChange={(e) => setFiltro({ ...filtro, vehiculo: e.target.value })}
          >
            <option value="TODOS">Todos</option>
            <option value="MOTO">Motos</option>
            <option value="MOTOCARGUERO">Motocargueros</option>
          </select>
          <button type="submit" disabled={consultar.isPending}>
            {consultar.isPending ? 'Generando…' : 'Generar Estadística'}
          </button>
          <button
            type="button"
            className="secundario"
            onClick={() => {
              setFiltro(inicial());
              consultar.reset();
            }}
          >
            Limpiar Filtros
          </button>
        </form>

        {consultar.error && <p className="mensaje error">{leerErrorApi(consultar.error).mensaje}</p>}
        {resultado?.mensaje && <p className="sutil">{resultado.mensaje}</p>}

        {resultado && resultado.modelos.length > 0 && (
          <>
            <div className="tabla-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Puesto</th>
                    <th>Marca y modelo</th>
                    <th>Tipo de vehículo</th>
                    <th>Unidades vendidas</th>
                    <th>Monto total</th>
                  </tr>
                </thead>
                <tbody>
                  {resultado.modelos.map((m, i) => (
                    <tr key={`${m.marca}-${m.modelo}-${m.tipoVehiculo}`}>
                      <td>{i + 1}</td>
                      <td>
                        {m.marca} {m.modelo}
                      </td>
                      <td>{ETIQUETA_VEHICULO[m.tipoVehiculo]}</td>
                      <td>{m.unidades}</td>
                      <td>S/ {m.monto.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h3>Top de modelos por unidades</h3>
            <div className="rejilla">
              {resultado.modelos.slice(0, 5).map((m) => (
                <label key={`${m.marca}-${m.modelo}-${m.tipoVehiculo}`}>
                  {m.marca} {m.modelo}: {m.unidades}
                  <meter min={0} max={maximo} value={m.unidades} />
                </label>
              ))}
            </div>
          </>
        )}
      </div>

      <ProductosMasVendidos />
    </section>
  );
}
