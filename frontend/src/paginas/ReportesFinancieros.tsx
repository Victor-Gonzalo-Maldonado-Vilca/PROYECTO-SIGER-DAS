import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { HistorialReportes } from '../componentes/HistorialReportes';
import { periodoActual, type TipoPeriodo } from '../componentes/periodo';
import { ResumenReporte } from '../componentes/ResumenReporte';
import type { AreaNegocio, ReporteGenerado } from '../tipos';

// MOD-09 ILA-0060 a ILA-0063; generación: SEL-29, SEL-30, INP-75, INP-76, BTN-68 y BTN-69.

const inicial = () => ({ tipoPeriodo: 'MENSUAL' as TipoPeriodo, areaId: '', ...periodoActual('MENSUAL') });

export default function ReportesFinancieros() {
  const consultas = useQueryClient();
  const [form, setForm] = useState(inicial);
  const areas = useQuery({
    queryKey: ['ingresos', 'areas'],
    queryFn: async () => (await api.get<AreaNegocio[]>('/ingresos/areas')).data,
  });
  const generar = useMutation({
    mutationFn: async (datos: typeof form) => (await api.post<ReporteGenerado>('/reportes', datos)).data,
    onSuccess: () => consultas.invalidateQueries({ queryKey: ['reportes'] }),
  });
  const error = generar.error ? leerErrorApi(generar.error) : null;
  const errorPagina = error ?? (areas.error ? leerErrorApi(areas.error) : null);
  const clase = (campo: string) => (error?.campo === campo ? 'invalido' : '');

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    generar.mutate(form);
  };

  return (
    <section>
      <div className="encabezado">
        <h2>Reportes financieros</h2>
      </div>

      <form className="tarjeta" onSubmit={enviar} noValidate>
        <h3>Generar reporte por período</h3>
        <div className="rejilla">
          <label className={clase('tipoPeriodo')}>
            Tipo de período
            <select
              value={form.tipoPeriodo}
              onChange={(e) => {
                const tipoPeriodo = e.target.value as TipoPeriodo;
                setForm({ ...form, tipoPeriodo, ...periodoActual(tipoPeriodo) });
              }}
            >
              <option value="SEMANAL">Semanal</option>
              <option value="MENSUAL">Mensual</option>
            </select>
          </label>
          <label className={clase('desde')}>
            Fecha de inicio
            <input
              type="date"
              aria-invalid={error?.campo === 'desde'}
              value={form.desde}
              onChange={(e) => setForm({ ...form, desde: e.target.value })}
            />
          </label>
          <label>
            Fecha de fin
            <input type="date" value={form.hasta} onChange={(e) => setForm({ ...form, hasta: e.target.value })} />
          </label>
          <label className={clase('areaId')}>
            Área de negocio
            <select value={form.areaId} onChange={(e) => setForm({ ...form, areaId: e.target.value })}>
              <option value="">Todas las áreas</option>
              {(areas.data ?? []).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
            </select>
          </label>
        </div>
        {errorPagina && <p className="mensaje error">{errorPagina.mensaje}</p>}
        <div className="acciones">
          <button
            type="button"
            className="secundario"
            disabled={generar.isPending}
            onClick={() => {
              setForm(inicial());
              generar.reset();
            }}
          >
            Cancelar
          </button>
          <button type="submit" disabled={generar.isPending}>
            {generar.isPending ? 'Generando…' : 'Generar Reporte'}
          </button>
        </div>
      </form>

      {generar.data && (
        <div className="tarjeta">
          <p className="mensaje exito">{generar.data.mensaje}</p>
          <ResumenReporte reporte={generar.data} />
        </div>
      )}

      <HistorialReportes />
    </section>
  );
}
