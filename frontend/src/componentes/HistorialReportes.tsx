import { Campo } from '@/componentes/Campo';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { Modal } from '@/componentes/Modal';
import { Acciones, TituloSeccion } from '@/componentes/Panel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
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

  const columnas: Columna<FilaReporte>[] = [
    { id: 'codigo', header: 'Código', accessorFn: (r) => r.codigo },
    { id: 'periodo', header: 'Período', accessorFn: (r) => r.desde, cell: ({ row: { original: r } }) => `${dia(r.desde)} – ${dia(r.hasta)}` },
    { id: 'area', header: 'Área', accessorFn: (r) => r.area },
    {
      id: 'generado',
      header: 'Generado',
      accessorFn: (r) => r.fechaGeneracion,
      cell: ({ row }) => new Date(row.original.fechaGeneracion).toLocaleString('es-PE'),
    },
    {
      id: 'acciones',
      header: 'Acciones',
      enableSorting: false,
      cell: ({ row: { original: r } }) => (
        <div className="flex justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              limpiarAvisos();
              setSeleccion(r.id);
            }}
          >
            Ver
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive-strong"
            onClick={() => {
              limpiarAvisos();
              setMotivo('');
              setAEliminar(r);
            }}
          >
            Eliminar
          </Button>
        </div>
      ),
    },
  ];
  const cancelarEliminacion = () => {
    limpiarAvisos();
    setAEliminar(null);
  };

  return (
    <section className="flex flex-col gap-3">
      <TituloSeccion>Historial de reportes</TituloSeccion>
      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {errorPagina && <Mensaje tono="error">{leerErrorApi(errorPagina).mensaje}</Mensaje>}

      <form className="flex flex-wrap items-end gap-3" onSubmit={buscar} noValidate>
        <Campo etiqueta="Buscar por código o área" className="w-full sm:w-64">
          <Input placeholder="Código o área" value={criterios.q} onChange={(e) => setCriterios({ ...criterios, q: e.target.value })} />
        </Campo>
        <Campo etiqueta="Período desde" className="w-full sm:w-44">
          <Input type="date" value={criterios.desde} onChange={(e) => setCriterios({ ...criterios, desde: e.target.value })} />
        </Campo>
        <Campo etiqueta="Período hasta" className="w-full sm:w-44">
          <Input type="date" value={criterios.hasta} onChange={(e) => setCriterios({ ...criterios, hasta: e.target.value })} />
        </Campo>
        <Button type="submit" variant="outline">Buscar</Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            limpiarAvisos();
            setCriterios(SIN_FILTRO);
            setFiltro(SIN_FILTRO);
          }}
        >
          Limpiar filtros
        </Button>
      </form>

      <DataTable
        columnas={columnas}
        datos={reportes}
        idDeFila={(r) => String(r.id)}
        cargando={lista.isPending}
        vacio={lista.isError ? 'No se pudo cargar el listado.' : 'No hay reportes.'}
      />

      {reporte && (
        <>
          <div className="documento-imprimible flex flex-col gap-3">
            <TituloSeccion>Reporte financiero {reporte.codigo}</TituloSeccion>
            <p data-slot="texto" className="text-sm">
              Período {dia(reporte.desde)} – {dia(reporte.hasta)} · {reporte.area}
            </p>
            <ResumenReporte reporte={reporte} />
          </div>
          <Acciones className="no-imprimir">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                limpiarAvisos();
                setSeleccion(null);
              }}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={exportar.isPending}
              onClick={() => {
                limpiarAvisos();
                exportar.mutate(reporte.id);
              }}
            >
              {exportar.isPending ? 'Generando…' : 'Exportar PDF'}
            </Button>
            <Button type="button" disabled={imprimir.isPending} onClick={() => imprimir.mutate(reporte.id)}>
              {imprimir.isPending ? 'Preparando…' : 'Imprimir'}
            </Button>
          </Acciones>
        </>
      )}

      {aEliminar && (
        <Modal titulo={`Eliminar reporte ${aEliminar.codigo}`} alCerrar={cancelarEliminacion} ocupado={eliminar.isPending}>
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              eliminar.mutate(aEliminar.id);
            }}
          >
            <p data-slot="texto" className="text-sm">¿Está seguro de que desea eliminar el reporte seleccionado?</p>
            <Campo etiqueta="Motivo de eliminación">
              <Input maxLength={200} value={motivo} aria-invalid={Boolean(eliminar.error)} onChange={(e) => setMotivo(e.target.value)} />
            </Campo>
            {eliminar.error && <Mensaje tono="error">{leerErrorApi(eliminar.error).mensaje}</Mensaje>}
            <Acciones>
              <Button type="button" variant="outline" disabled={eliminar.isPending} onClick={cancelarEliminacion}>
                Cancelar
              </Button>
              <Button type="submit" variant="destructive" disabled={eliminar.isPending}>
                {eliminar.isPending ? 'Eliminando…' : 'Confirmar Eliminación'}
              </Button>
            </Acciones>
          </form>
        </Modal>
      )}
    </section>
  );
}
