import { Campo } from '@/componentes/Campo';
import { FormSection } from '@/componentes/FormSection';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { Acciones } from '@/componentes/Panel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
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

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    generar.mutate(form);
  };

  return (
    <section className="flex flex-col gap-section">
      <PageHeader titulo="Reportes financieros" />

      <form className="flex flex-col gap-section" onSubmit={enviar} noValidate>
        <FormSection titulo="Generar reporte por período">
          <Campo etiqueta="Tipo de período">
            <NativeSelect
              value={form.tipoPeriodo}
              aria-invalid={error?.campo === 'tipoPeriodo'}
              onChange={(e) => {
                const tipoPeriodo = e.target.value as TipoPeriodo;
                setForm({ ...form, tipoPeriodo, ...periodoActual(tipoPeriodo) });
              }}
            >
              <option value="SEMANAL">Semanal</option>
              <option value="MENSUAL">Mensual</option>
            </NativeSelect>
          </Campo>
          <Campo etiqueta="Fecha de inicio">
            <Input
              type="date"
              aria-invalid={error?.campo === 'desde'}
              value={form.desde}
              onChange={(e) => setForm({ ...form, desde: e.target.value })}
            />
          </Campo>
          <Campo etiqueta="Fecha de fin">
            <Input type="date" value={form.hasta} onChange={(e) => setForm({ ...form, hasta: e.target.value })} />
          </Campo>
          <Campo etiqueta="Área de negocio">
            <NativeSelect value={form.areaId} aria-invalid={error?.campo === 'areaId'} onChange={(e) => setForm({ ...form, areaId: e.target.value })}>
              <option value="">Todas las áreas</option>
              {(areas.data ?? []).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
            </NativeSelect>
          </Campo>
        </FormSection>
        {errorPagina && <Mensaje tono="error">{errorPagina.mensaje}</Mensaje>}
        <Acciones>
          <Button
            type="button"
            variant="outline"
            disabled={generar.isPending}
            onClick={() => {
              setForm(inicial());
              generar.reset();
            }}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={generar.isPending}>
            {generar.isPending ? 'Generando…' : 'Generar Reporte'}
          </Button>
        </Acciones>
      </form>

      {generar.data && (
        <section className="flex flex-col gap-3">
          <Mensaje tono="exito">{generar.data.mensaje}</Mensaje>
          <ResumenReporte reporte={generar.data} />
        </section>
      )}

      <HistorialReportes />
    </section>
  );
}
