import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { EyeIcon, FileDownIcon, FileTextIcon, PrinterIcon, Trash2Icon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { api, leerErrorApi } from '../api/cliente';
import type { FilaReporte } from '../tipos';
import type { AccionReporte } from './VistaReporte';
import { Alerta } from '@/componentes/Alerta';
import { Campo } from '@/componentes/Campo';
import { DialogoConfirmacion } from '@/componentes/DialogoConfirmacion';
import { MenuAcciones } from '@/componentes/MenuAcciones';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { TableCell, TableRow } from '@/componentes/ui/table';

// ILA-0061 y ILA-0063: SEL-31, TBL-39, LBL-36, BTN-71, INP-77 y MOD de eliminación.

const SIN_FILTRO = { q: '', desde: '', hasta: '' };

const dia = (fecha: string) => fecha.split('-').reverse().join('/');

// Abrir un reporte (Ver, Imprimir, Exportar PDF) pasa a la vista interna que monta la pantalla.
export function HistorialReportes({ alAbrir }: { alAbrir: (id: number, accion?: AccionReporte) => void }) {
  const consultas = useQueryClient();
  const [criterios, setCriterios] = useState(SIN_FILTRO);
  const [filtro, setFiltro] = useState(SIN_FILTRO);
  const [aEliminar, setAEliminar] = useState<FilaReporte | null>(null);
  const [motivo, setMotivo] = useState('');

  const lista = useQuery({
    queryKey: ['reportes', 'lista', filtro],
    queryFn: async () => (await api.get<FilaReporte[]>('/reportes', { params: filtro })).data,
  });
  const eliminar = useMutation({
    mutationFn: async (id: number) =>
      (await api.delete<{ mensaje: string }>(`/reportes/${id}`, { data: { motivo } })).data,
    onSuccess: (r) => {
      toast.success(r.mensaje); // MSG-147
      setAEliminar(null);
      return consultas.invalidateQueries({ queryKey: ['reportes', 'lista'] });
    },
  });

  const limpiarAvisos = () => eliminar.reset();
  const buscar = (e: FormEvent) => {
    e.preventDefault();
    limpiarAvisos();
    setFiltro(criterios);
    void consultas.invalidateQueries({ queryKey: ['reportes', 'lista'] });
  };

  const errorPagina = lista.error;
  const reportes = lista.data ?? [];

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
                        alSeleccionar: () => alAbrir(r.id),
                      },
                      { etiqueta: 'Imprimir', icono: PrinterIcon, alSeleccionar: () => alAbrir(r.id, 'imprimir') },
                      { etiqueta: 'Exportar PDF', icono: FileDownIcon, alSeleccionar: () => alAbrir(r.id, 'exportar') },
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
