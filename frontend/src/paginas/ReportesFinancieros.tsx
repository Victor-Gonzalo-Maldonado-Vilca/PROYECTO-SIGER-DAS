import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChartColumnIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { api, leerErrorApi } from '../api/cliente';
import { HistorialReportes } from '../componentes/HistorialReportes';
import { periodoActual, type TipoPeriodo } from '../componentes/periodo';
import { ResumenReporte } from '../componentes/ResumenReporte';
import { VistaReporte, type AccionReporte } from '../componentes/VistaReporte';
import type { AreaNegocio, ReporteGenerado } from '../tipos';
import { Alerta } from '@/componentes/Alerta';
import { Campo } from '@/componentes/Campo';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Spinner } from '@/componentes/ui/spinner';

// MOD-09 ILA-0060 a ILA-0063; generación: SEL-29, SEL-30, INP-75, INP-76, BTN-68 y BTN-69.

const inicial = () => ({ tipoPeriodo: 'MENSUAL' as TipoPeriodo, areaId: '', ...periodoActual('MENSUAL') });

export default function ReportesFinancieros() {
  const consultas = useQueryClient();
  const [form, setForm] = useState(inicial);
  const [abierto, setAbierto] = useState<{ id: number; accion?: AccionReporte } | null>(null);
  const areas = useQuery({
    queryKey: ['ingresos', 'areas'],
    queryFn: async () => (await api.get<AreaNegocio[]>('/ingresos/areas')).data,
  });
  const generar = useMutation({
    mutationFn: async (datos: typeof form) => (await api.post<ReporteGenerado>('/reportes', datos)).data,
    onSuccess: (r) => {
      toast.success(r.mensaje);
      return consultas.invalidateQueries({ queryKey: ['reportes'] });
    },
  });
  const error = generar.error ? leerErrorApi(generar.error) : null;
  const errorPagina = error ?? (areas.error ? leerErrorApi(areas.error) : null);
  const mensaje = (campo: string) => (error?.campo === campo ? error.mensaje : undefined);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    generar.mutate(form);
  };

  // Vista interna (S19): el reporte abierto ocupa la pantalla y "Volver a reportes" regresa al listado.
  if (abierto) return <VistaReporte key={abierto.id} id={abierto.id} accionInicial={abierto.accion} alVolver={() => setAbierto(null)} />;

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={ChartColumnIcon}
        titulo="Reportes financieros"
        descripcion="Genere el resumen de ingresos, egresos y utilidad por área y consulte los reportes anteriores."
      />

      <Card>
        <form className="flex flex-col gap-4" onSubmit={enviar} noValidate>
          <CardHeader>
            <CardTitle>Generar reporte por período</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Campo id="reporte-tipo" etiqueta="Tipo de período" error={mensaje('tipoPeriodo')}>
                <NativeSelect
                  value={form.tipoPeriodo}
                  onChange={(e) => {
                    const tipoPeriodo = e.target.value as TipoPeriodo;
                    setForm({ ...form, tipoPeriodo, ...periodoActual(tipoPeriodo) });
                  }}
                >
                  <option value="SEMANAL">Semanal</option>
                  <option value="MENSUAL">Mensual</option>
                </NativeSelect>
              </Campo>
              <Campo id="reporte-desde" etiqueta="Fecha de inicio" error={mensaje('desde')}>
                <Input type="date" value={form.desde} onChange={(e) => setForm({ ...form, desde: e.target.value })} />
              </Campo>
              <Campo id="reporte-hasta" etiqueta="Fecha de fin">
                <Input type="date" value={form.hasta} onChange={(e) => setForm({ ...form, hasta: e.target.value })} />
              </Campo>
              <Campo id="reporte-area" etiqueta="Área de negocio" error={mensaje('areaId')}>
                <NativeSelect value={form.areaId} onChange={(e) => setForm({ ...form, areaId: e.target.value })}>
                  <option value="">Todas las áreas</option>
                  {(areas.data ?? []).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nombre}
                    </option>
                  ))}
                </NativeSelect>
              </Campo>
            </div>
            {errorPagina && <Alerta tono="error">{errorPagina.mensaje}</Alerta>}
          </CardContent>
          <CardFooter>
            <Button
              variant="secondary"
              disabled={generar.isPending}
              onClick={() => {
                setForm(inicial());
                generar.reset();
              }}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={generar.isPending}>
              {generar.isPending && <Spinner aria-hidden="true" role="presentation" />}
              {generar.isPending ? 'Generando…' : 'Generar Reporte'}
            </Button>
          </CardFooter>
        </form>
      </Card>

      {generar.data && (
        <Card>
          <CardContent className="flex flex-col gap-4">
            <ResumenReporte reporte={generar.data} />
          </CardContent>
        </Card>
      )}

      <HistorialReportes alAbrir={(id, accion) => setAbierto({ id, accion })} />
    </section>
  );
}
