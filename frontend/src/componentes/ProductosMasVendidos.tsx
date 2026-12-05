import { useMutation, useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import type { CategoriaEstadistica, ProductosVendidos } from '../tipos';
import { periodoActual, type TipoPeriodo } from './periodo';

// MOD-09 ILA-0064: SEL-33, SEL-34, INP-78, INP-79, BTN-79, BTN-80, TBL-42 y GRF-02.

const inicial = () => ({ tipo: 'MENSUAL' as TipoPeriodo, categoria: 'TODAS', ...periodoActual('MENSUAL') });

export default function ProductosMasVendidos() {
  const [filtro, setFiltro] = useState(inicial);
  const categorias = useQuery({
    queryKey: ['estadisticas', 'categorias'],
    queryFn: async () => (await api.get<CategoriaEstadistica[]>('/estadisticas/categorias')).data,
  });
  const consultar = useMutation({
    mutationFn: async ({ desde, hasta, categoria }: typeof filtro) =>
      (await api.get<ProductosVendidos>('/estadisticas/productos', { params: { desde, hasta, categoria } })).data,
  });
  const resultado = consultar.data;
  const maximo = resultado?.productos[0]?.cantidad ?? 0;
  const error = consultar.error ?? categorias.error;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    consultar.mutate(filtro);
  };

  return (
    <div className="tarjeta">
      <h3>
        Productos más vendidos <span className="sutil">ILA-0064</span>
      </h3>
      <p className="banner">
        Ranking de repuestos vendidos en el período, de mayor a menor cantidad. Elija el rango y la categoría.
      </p>
      <form className="busqueda" onSubmit={enviar} noValidate>
        <select
          aria-label="Tipo de período de productos"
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
          aria-label="Fecha de inicio de productos"
          value={filtro.desde}
          onChange={(e) => setFiltro({ ...filtro, desde: e.target.value })}
        />
        <input
          type="date"
          aria-label="Fecha de fin de productos"
          value={filtro.hasta}
          onChange={(e) => setFiltro({ ...filtro, hasta: e.target.value })}
        />
        <select
          aria-label="Categoría"
          value={filtro.categoria}
          disabled={categorias.isPending}
          onChange={(e) => setFiltro({ ...filtro, categoria: e.target.value })}
        >
          <option value="TODAS">Todas las categorías</option>
          {categorias.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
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

      {error && <p className="mensaje error">{leerErrorApi(error).mensaje}</p>}
      {resultado?.mensaje && <p className="sutil">{resultado.mensaje}</p>}

      {resultado && resultado.productos.length > 0 && (
        <>
          <div className="tabla-scroll">
            <table>
              <thead>
                <tr>
                  <th>Puesto</th>
                  <th>Código</th>
                  <th>Producto</th>
                  <th>Categoría</th>
                  <th>Cantidad vendida</th>
                  <th>Monto total</th>
                </tr>
              </thead>
              <tbody>
                {resultado.productos.map((p, i) => (
                  <tr key={p.codigo}>
                    <td>{i + 1}</td>
                    <td>{p.codigo}</td>
                    <td>{p.nombre}</td>
                    <td>{p.categoria}</td>
                    <td>{p.cantidad}</td>
                    <td>S/ {p.monto.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3>Top de productos por cantidad</h3>
          <div className="rejilla">
            {resultado.productos.slice(0, 5).map((p) => (
              <label key={p.codigo}>
                {p.nombre}: {p.cantidad}
                <meter min={0} max={maximo} value={p.cantidad} />
              </label>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
