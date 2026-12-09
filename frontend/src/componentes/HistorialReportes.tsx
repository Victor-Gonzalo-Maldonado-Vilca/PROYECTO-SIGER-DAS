import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { EyeIcon, FileDownIcon, FileTextIcon, PrinterIcon, Trash2Icon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { api, leerErrorApi } from '../api/cliente';
import type { FilaReporte, ReporteCompleto } from '../tipos';
import { ResumenReporte } from './ResumenReporte';
import { Alerta } from '@/componentes/Alerta';
import { Campo } from '@/componentes/Campo';
import { DialogoConfirmacion } from '@/componentes/DialogoConfirmacion';
import { MenuAcciones } from '@/componentes/MenuAcciones';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { Spinner } from '@/componentes/ui/spinner';
import { TableCell, TableRow } from '@/componentes/ui/table';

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
      toast.success(r.mensaje); // MSG-143
      window.print();
    },
  });
  const exportar = useMutation({
    mutationFn: async (id: number) =>
      (await api.post<{ mensaje: string; nombreArchivo: string; contenido: string }>(`/reportes/${id}/pdf`)).data,
    onSuccess: (r) => {
      descargarPdf(r.nombreArchivo, r.contenido);
      toast.success(r.mensaje); // MSG-143
    },
  });
  const eliminar = useMutation({
    mutationFn: async (id: number) =>
      (await api.delete<{ mensaje: string }>(`/reportes/${id}`, { data: { motivo } })).data,
    onSuccess: (r, id) => {
      toast.success(r.mensaje); // MSG-147
      setAEliminar(null);
      if (seleccion === id) setSeleccion(null);
      return consultas.invalidateQueries({ queryKey: ['reportes', 'lista'] });
    },
  });

  const limpiarAvisos = () => {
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

  const girando = <Spinner aria-hidden="true" role="presentation" />;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-1">
          <CardTitle>Historial de reportes</CardTitle>
          <CardDescription>Reportes generados; consulte, exporte o elimine cada uno.</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {errorPagina && <Alerta tono="error">{leerErrorApi(errorPagina).mensaje}</Alerta>}

        <form className="flex flex-wrap items-end gap-3" onSubmit={buscar} noValidate>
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
            className="w-auto"
            value={criterios.desde}
            onChange={(e) => setCriterios({ ...criterios, desde: e.target.value })}
          />
          <Input
            type="date"
            aria-label="Período hasta"
            className="w-auto"
            value={criterios.hasta}
            onChange={(e) => setCriterios({ ...criterios, hasta: e.target.value })}
          />
          <Button type="submit">Buscar</Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              limpiarAvisos();
              setCriterios(SIN_FILTRO);
              setFiltro(SIN_FILTRO);
            }}
          >
            Limpiar filtros
          </Button>
        </form>

        <TablaDatos
          columnas={['Código', 'Período', 'Área', 'Generado', { contenido: 'Acciones', className: 'text-right' }]}
          filas={reportes.length}
          cargando={lista.isPending}
          vacio={{
            titulo: lista.isError ? 'No se pudo cargar el listado.' : 'No hay reportes.',
            icono: FileTextIcon,
          }}
        >
          {reportes.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="tabular-nums">{r.codigo}</TableCell>
              <TableCell className="tabular-nums">
                {dia(r.desde)} – {dia(r.hasta)}
              </TableCell>
              <TableCell>{r.area}</TableCell>
              <TableCell className="tabular-nums">{new Date(r.fechaGeneracion).toLocaleString('es-PE')}</TableCell>
              <TableCell>
                <div className="flex justify-end">
                  <MenuAcciones
                    etiqueta={`Acciones de ${r.codigo}`}
                    acciones={[
                      {
                        etiqueta: 'Ver',
                        icono: EyeIcon,
                        alSeleccionar: () => {
                          limpiarAvisos();
                          setSeleccion(r.id);
                        },
                      },
                      { etiqueta: 'Imprimir', icono: PrinterIcon, alSeleccionar: () => imprimir.mutate(r.id) },
                      { etiqueta: 'Exportar PDF', icono: FileDownIcon, alSeleccionar: () => exportar.mutate(r.id) },
                      {
                        etiqueta: 'Eliminar',
                        icono: Trash2Icon,
                        destructiva: true,
                        alSeleccionar: () => {
                          limpiarAvisos();
                          setMotivo('');
                          setAEliminar(r);
                        },
                      },
                    ]}
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>

        {reporte && (
          <>
            <div className="documento-imprimible flex flex-col gap-4 rounded-lg border p-5">
              <div className="flex flex-col gap-1">
                <h3 className="text-lg font-semibold">Reporte financiero {reporte.codigo}</h3>
                <p className="text-sm text-muted-foreground tabular-nums">
                  Período {dia(reporte.desde)} – {dia(reporte.hasta)} · {reporte.area}
                </p>
              </div>
              <ResumenReporte reporte={reporte} />
            </div>
            <div className="no-imprimir flex flex-wrap justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  limpiarAvisos();
                  setSeleccion(null);
                }}
              >
                Cancelar
              </Button>
              <Button
                variant="secondary"
                disabled={exportar.isPending}
                onClick={() => {
                  limpiarAvisos();
                  exportar.mutate(reporte.id);
                }}
              >
                {exportar.isPending && girando}
                {exportar.isPending ? 'Generando…' : 'Exportar PDF'}
              </Button>
              <Button disabled={imprimir.isPending} onClick={() => imprimir.mutate(reporte.id)}>
                {imprimir.isPending && girando}
                {imprimir.isPending ? 'Preparando…' : 'Imprimir'}
              </Button>
            </div>
          </>
        )}
      </CardContent>

      {aEliminar && (
        <DialogoConfirmacion
          titulo={`Eliminar reporte ${aEliminar.codigo}`}
          descripcion="¿Está seguro de que desea eliminar el reporte seleccionado?"
          etiquetaConfirmar="Confirmar Eliminación"
          procesando={eliminar.isPending}
          alCerrar={() => {
            limpiarAvisos();
            setAEliminar(null);
          }}
          alConfirmar={() => eliminar.mutate(aEliminar.id)}
        >
          <Campo
            id="motivo-eliminar-reporte"
            etiqueta="Motivo de eliminación"
            error={eliminar.error ? leerErrorApi(eliminar.error).mensaje : undefined}
          >
            <Input maxLength={200} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          </Campo>
        </DialogoConfirmacion>
      )}
    </Card>
  );
}
