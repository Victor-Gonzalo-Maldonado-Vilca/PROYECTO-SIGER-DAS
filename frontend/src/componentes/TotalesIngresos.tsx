import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import type { AreaNegocio, TotalesIngresos as Totales } from '../tipos';

// ILA-0059: SEL-22, INP-65, INP-66, SEL-23, TBL-29 y LBL-23.

const iso = (d: Date) => new Intl.DateTimeFormat('en-CA').format(d);

// Semana de lunes a domingo o mes calendario actual.
function periodoActual(tipo: 'SEMANAL' | 'MENSUAL') {
  const hoy = new Date();
  const [anio, mes, dia] = [hoy.getFullYear(), hoy.getMonth(), hoy.getDate()];
  if (tipo === 'MENSUAL') return { desde: iso(new Date(anio, mes, 1)), hasta: iso(new Date(anio, mes + 1, 0)) };
  const lunes = dia - ((hoy.getDay() + 6) % 7);
  return { desde: iso(new Date(anio, mes, lunes)), hasta: iso(new Date(anio, mes, lunes + 6)) };
}

const inicial = () => ({ tipo: 'SEMANAL' as const, areaId: '', ...periodoActual('SEMANAL') });

export function TotalesIngresos({ areas }: { areas: AreaNegocio[] }) {
  const [filtro, setFiltro] = useState<{ tipo: 'SEMANAL' | 'MENSUAL'; areaId: string; desde: string; hasta: string }>(inicial);
  const consultar = useMutation({
    mutationFn: async ({ desde, hasta, areaId }: typeof filtro) =>
      (await api.get<Totales>('/ingresos/totales', { params: { desde, hasta, areaId } })).data,
  });
  const resultado = consultar.data;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    consultar.mutate(filtro);
  };

  return (
    <div className="tarjeta">
      <h3>Total de ingresos por área y período</h3>
      <form className="busqueda" onSubmit={enviar} noValidate>
        <select
          aria-label="Tipo de período"
          value={filtro.tipo}
          onChange={(e) => {
            const tipo = e.target.value as 'SEMANAL' | 'MENSUAL';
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
        <select aria-label="Área de negocio" value={filtro.areaId} onChange={(e) => setFiltro({ ...filtro, areaId: e.target.value })}>
          <option value="">Todas las áreas</option>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nombre}
            </option>
          ))}
        </select>
        <button type="submit" disabled={consultar.isPending}>
          {consultar.isPending ? 'Consultando…' : 'Consultar'}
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
      {resultado && (
        <>
          <div className="tabla-scroll">
            <table>
              <thead>
                <tr>
                  <th>Área</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {resultado.areas.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="sutil">
                      No hay ingresos en el período consultado.
                    </td>
                  </tr>
                ) : (
                  resultado.areas.map((a) => (
                    <tr key={a.areaId}>
                      <td>{a.area}</td>
                      <td>S/ {a.total.toFixed(2)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p>
            <strong>Total general de ingresos: S/ {resultado.total.toFixed(2)}</strong>
          </p>
        </>
      )}
    </div>
  );
}
