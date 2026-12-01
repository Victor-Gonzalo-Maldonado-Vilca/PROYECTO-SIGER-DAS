import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import type { FilaReporte, ReporteCompleto } from '../tipos';
import { ResumenReporte } from './ResumenReporte';

// ILA-0061 y ILA-0063: SEL-31, TBL-39, LBL-36, BTN-71, INP-77 y MOD de eliminación.

const SIN_FILTRO = { q: '', desde: '', hasta: '' };

const dia = (fecha: string) => fecha.split('-').reverse().join('/');

function descargarPdf(nombre: string, base64: string) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  URL.revokeObjectURL(url);
}

export function HistorialReportes() {
  const consultas = useQueryClient();
  const [criterios, setCriterios] = useState(SIN_FILTRO);
  const [filtro, setFiltro] = useState(SIN_FILTRO);
  const [seleccion, setSeleccion] = useState<number | null>(null);
  const [aEliminar, setAEliminar] = useState<FilaReporte | null>(null);
  const [motivo, setMotivo] = useState('');
  const [exito, setExito] = useState<string | null>(null);

  const lista = useQuery({
    queryKey: ['reportes', 'lista', filtro],
    queryFn: async () => (await api.get<FilaReporte[]>('/reportes', { params: filtro })).data,
  });
  const detalle = useQuery({
    queryKey: ['reportes', 'detalle', seleccion],
    queryFn: async () => (await api.get<ReporteCompleto>(`/reportes/${seleccion}`)).data,
    enabled: seleccion !== null,
  });
  const imprimir = useMutation({
    mutationFn: async (id: number) => (await api.post<{ mensaje: string }>(`/reportes/${id}/impresion`)).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // MSG-143
      window.print();
    },
  });
  const exportar = useMutation({
    mutationFn: async (id: number) =>
      (await api.post<{ mensaje: string; nombreArchivo: string; contenido: string }>(`/reportes/${id}/pdf`)).data,
    onSuccess: (r) => {
      descargarPdf(r.nombreArchivo, r.contenido);
      setExito(r.mensaje); // MSG-143
    },
  });
  const eliminar = useMutation({
    mutationFn: async (id: number) =>
      (await api.delete<{ mensaje: string }>(`/reportes/${id}`, { data: { motivo } })).data,
    onSuccess: (r, id) => {
      setExito(r.mensaje); // MSG-147
      setAEliminar(null);
      if (seleccion === id) setSeleccion(null);
      return consultas.invalidateQueries({ queryKey: ['reportes', 'lista'] });
    },
  });

  const limpiarAvisos = () => {
    setExito(null);
    imprimir.reset();
    exportar.reset();
    eliminar.reset();
  };
  const buscar = (e: FormEvent) => {
    e.preventDefault();
    limpiarAvisos();
    setFiltro(criterios);
    void consultas.invalidateQueries({ queryKey: ['reportes', 'lista'] });
  };

  const errorPagina = lista.error ?? detalle.error ?? imprimir.error ?? exportar.error;
  const reportes = lista.data ?? [];
  const reporte = seleccion === null ? undefined : detalle.data;

  return (
    <div className="tarjeta">
      <h3>Historial de reportes</h3>
      {exito && <p className="mensaje exito">{exito}</p>}
      {errorPagina && <p className="mensaje error">{leerErrorApi(errorPagina).mensaje}</p>}

      <form className="busqueda" onSubmit={buscar} noValidate>
        <input
          aria-label="Buscar por código o área"
          placeholder="Código o área"
          value={criterios.q}
          onChange={(e) => setCriterios({ ...criterios, q: e.target.value })}
        />
        <input
          type="date"
          aria-label="Período desde"
          value={criterios.desde}
          onChange={(e) => setCriterios({ ...criterios, desde: e.target.value })}
        />
        <input
          type="date"
          aria-label="Período hasta"
          value={criterios.hasta}
          onChange={(e) => setCriterios({ ...criterios, hasta: e.target.value })}
        />
        <button type="submit">Buscar</button>
        <button
          type="button"
          className="secundario"
          onClick={() => {
            limpiarAvisos();
            setCriterios(SIN_FILTRO);
            setFiltro(SIN_FILTRO);
          }}
        >
          Limpiar filtros
        </button>
      </form>

      <div className="tabla-scroll">
        <table>
          <thead>
            <tr>
              <th>Código</th>
              <th>Período</th>
              <th>Área</th>
              <th>Generado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {reportes.length === 0 ? (
              <tr>
                <td colSpan={5} className="sutil">
                  {lista.isPending ? 'Cargando…' : lista.isError ? 'No se pudo cargar el listado.' : 'No hay reportes.'}
                </td>
              </tr>
            ) : (
              reportes.map((r) => (
                <tr key={r.id}>
                  <td>{r.codigo}</td>
                  <td>
                    {dia(r.desde)} – {dia(r.hasta)}
                  </td>
                  <td>{r.area}</td>
                  <td>{new Date(r.fechaGeneracion).toLocaleString('es-PE')}</td>
                  <td className="acciones-fila">
                    <button
                      className="secundario"
                      onClick={() => {
                        limpiarAvisos();
                        setSeleccion(r.id);
                      }}
                    >
                      Ver
                    </button>
                    <button
                      className="secundario"
                      onClick={() => {
                        limpiarAvisos();
                        setMotivo('');
                        setAEliminar(r);
                      }}
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {reporte && (
        <>
          <div className="documento-imprimible">
            <h3>Reporte financiero {reporte.codigo}</h3>
            <p>
              Período {dia(reporte.desde)} – {dia(reporte.hasta)} · {reporte.area}
            </p>
            <ResumenReporte reporte={reporte} />
          </div>
          <div className="acciones no-imprimir">
            <button
              className="secundario"
              onClick={() => {
                limpiarAvisos();
                setSeleccion(null);
              }}
            >
              Cancelar
            </button>
            <button
              disabled={exportar.isPending}
              onClick={() => {
                limpiarAvisos();
                exportar.mutate(reporte.id);
              }}
            >
              {exportar.isPending ? 'Generando…' : 'Exportar PDF'}
            </button>
            <button disabled={imprimir.isPending} onClick={() => imprimir.mutate(reporte.id)}>
              {imprimir.isPending ? 'Preparando…' : 'Imprimir'}
            </button>
          </div>
        </>
      )}

      {aEliminar && (
        <div className="fondo-modal">
          <form
            className="modal"
            role="dialog"
            aria-label="Confirmar eliminación"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              eliminar.mutate(aEliminar.id);
            }}
          >
            <h3>Eliminar reporte {aEliminar.codigo}</h3>
            <p>¿Está seguro de que desea eliminar el reporte seleccionado?</p>
            <label className={eliminar.error ? 'invalido' : ''}>
              Motivo de eliminación
              <input
                maxLength={200}
                value={motivo}
                aria-invalid={Boolean(eliminar.error)}
                onChange={(e) => setMotivo(e.target.value)}
              />
            </label>
            {eliminar.error && <p className="mensaje error">{leerErrorApi(eliminar.error).mensaje}</p>}
            <div className="acciones">
              <button
                type="button"
                className="secundario"
                disabled={eliminar.isPending}
                onClick={() => {
                  limpiarAvisos();
                  setAEliminar(null);
                }}
              >
                Cancelar
              </button>
              <button type="submit" disabled={eliminar.isPending}>
                {eliminar.isPending ? 'Eliminando…' : 'Confirmar Eliminación'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
