import { Eye, FileBarChart, Search, Trash2 } from 'lucide-react';
import { Campo } from '@/componentes/Campo';
import { Codigo, FechaHora } from '@/componentes/celdas';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { TituloSeccion } from '@/componentes/Panel';
import { RowActions } from '@/componentes/RowActions';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import type { FilaReporte } from '../tipos';

// ILA-0061 y ILA-0063: SEL-31, TBL-39, LBL-36, BTN-71, INP-77 y MOD de eliminación.

const SIN_FILTRO = { q: '', desde: '', hasta: '' };

const dia = (fecha: string) => fecha.split('-').reverse().join('/');

// D22: «Ver» abre la vista propia del reporte (VistaReporte).
export function HistorialReportes({ alVer }: { alVer: (id: number) => void }) {
  const consultas = useQueryClient();
  const [criterios, setCriterios] = useState(SIN_FILTRO);
  const [filtro, setFiltro] = useState(SIN_FILTRO);
  const [aEliminar, setAEliminar] = useState<FilaReporte | null>(null);
  const [motivo, setMotivo] = useState('');
  const [exito, setExito] = useState<string | null>(null);

  const lista = useQuery({
    queryKey: ['reportes', 'lista', filtro],
    queryFn: async () => (await api.get<FilaReporte[]>('/reportes', { params: filtro })).data,
  });
  const eliminar = useMutation({
    mutationFn: async (id: number) =>
      (await api.delete<{ mensaje: string }>(`/reportes/${id}`, { data: { motivo } })).data,
    onSuccess: (r, id) => {
      setExito(r.mensaje); // MSG-147
      setAEliminar(null);
      return consultas.invalidateQueries({ queryKey: ['reportes', 'lista'] });
    },
  });

  const limpiarAvisos = () => {
    setExito(null);
    eliminar.reset();
  };
  const buscar = (e: FormEvent) => {
    e.preventDefault();
    limpiarAvisos();
    setFiltro(criterios);
    void consultas.invalidateQueries({ queryKey: ['reportes', 'lista'] });
  };

  const errorPagina = lista.error;
  const reportes = lista.data ?? [];

  const columnas: Columna<FilaReporte>[] = [
    { id: 'codigo', header: 'Código', accessorFn: (r) => r.codigo, cell: ({ row }) => <Codigo>{row.original.codigo}</Codigo> },
    { id: 'periodo', header: 'Período', accessorFn: (r) => r.desde, cell: ({ row: { original: r } }) => `${dia(r.desde)} – ${dia(r.hasta)}` },
    { id: 'area', header: 'Área', accessorFn: (r) => r.area },
    {
      id: 'generado',
      header: 'Generado',
      accessorFn: (r) => r.fechaGeneracion,
      cell: ({ row }) => <FechaHora iso={row.original.fechaGeneracion} />,
    },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: r } }) => (
        <RowActions
          etiqueta={r.codigo}
          acciones={[
            {
              etiqueta: 'Ver',
              Icono: Eye,
              alSeleccionar: () => {
                limpiarAvisos();
                alVer(r.id);
              },
            },
            {
              etiqueta: 'Eliminar',
              Icono: Trash2,
              destructiva: true,
              alSeleccionar: () => {
                limpiarAvisos();
                setMotivo('');
                setAEliminar(r);
              },
            },
          ]}
        />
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

      <DataTable
        columnas={columnas}
        datos={reportes}
        idDeFila={(r) => String(r.id)}
        alAbrirFila={(r) => {
          limpiarAvisos();
          alVer(r.id);
        }}
        cargando={lista.isPending}
        IconoVacio={FileBarChart}
        vacio={lista.isError ? 'No se pudo cargar el listado.' : 'No hay reportes.'}
        herramientas={
          <form className="flex flex-wrap items-center gap-2" onSubmit={buscar} noValidate>
            <Input
              aria-label="Buscar por código o área"
              placeholder="Código o área"
              className="w-full sm:w-56"
              value={criterios.q}
              onChange={(e) => setCriterios({ ...criterios, q: e.target.value })}
            />
            <Input
              type="date"
              aria-label="Período desde"
              className="w-full sm:w-40"
              value={criterios.desde}
              onChange={(e) => setCriterios({ ...criterios, desde: e.target.value })}
            />
            <Input
              type="date"
              aria-label="Período hasta"
              className="w-full sm:w-40"
              value={criterios.hasta}
              onChange={(e) => setCriterios({ ...criterios, hasta: e.target.value })}
            />
            <Button type="submit" variant="outline">
              <Search data-icon="inline-start" aria-hidden="true" />
              Buscar
            </Button>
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
        }
      />

      <ConfirmDialog
        abierto={aEliminar !== null}
        titulo={aEliminar ? `Eliminar reporte ${aEliminar.codigo}` : 'Eliminar reporte'}
        descripcion="¿Está seguro de que desea eliminar el reporte seleccionado?"
        textoConfirmar="Confirmar Eliminación"
        textoOcupado="Eliminando…"
        ocupado={eliminar.isPending}
        destructivo
        alConfirmar={() => aEliminar && eliminar.mutate(aEliminar.id)}
        alCancelar={cancelarEliminacion}
      >
        <Campo etiqueta="Motivo de eliminación">
          <Input maxLength={200} value={motivo} aria-invalid={Boolean(eliminar.error)} onChange={(e) => setMotivo(e.target.value)} />
        </Campo>
        {eliminar.error && <Mensaje tono="error">{leerErrorApi(eliminar.error).mensaje}</Mensaje>}
      </ConfirmDialog>
    </section>
  );
}
