import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, Download, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DocumentoImprimible } from '@/componentes/DocumentoImprimible';
import { Mensaje } from '@/componentes/Mensaje';
import { Button } from '@/componentes/ui/button';
import { Skeleton } from '@/componentes/ui/skeleton';
import { useInterfaz } from '@/estado/interfaz';
import { api, leerErrorApi } from '../api/cliente';
import type { ReporteCompleto } from '../tipos';
import { ResumenReporte } from './ResumenReporte';

// ILA-0062 (ver, imprimir y exportar PDF); D22: el reporte ocupa su propia vista, como una hoja.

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

export function VistaReporte({ id, alVolver }: { id: number; alVolver: () => void }) {
  const [exito, setExito] = useState<string | null>(null);
  const fijarPestana = useInterfaz((s) => s.fijarPestana);
  const detalle = useQuery({
    queryKey: ['reportes', 'detalle', id],
    queryFn: async () => (await api.get<ReporteCompleto>(`/reportes/${id}`)).data,
  });
  const imprimir = useMutation({
    mutationFn: async () => (await api.post<{ mensaje: string }>(`/reportes/${id}/impresion`)).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // MSG-143
      window.print();
    },
  });
  const exportar = useMutation({
    mutationFn: async () =>
      (await api.post<{ mensaje: string; nombreArchivo: string; contenido: string }>(`/reportes/${id}/pdf`)).data,
    onSuccess: (r) => {
      descargarPdf(r.nombreArchivo, r.contenido);
      setExito(r.mensaje); // MSG-143
    },
  });
  const reporte = detalle.data;
  const error = detalle.error ?? imprimir.error ?? exportar.error;

  // El breadcrumb muestra el código del reporte abierto.
  useEffect(() => {
    if (reporte) fijarPestana(reporte.codigo);
    return () => fijarPestana(null);
  }, [reporte, fijarPestana]);

  const accion = (fn: () => void) => () => {
    setExito(null);
    imprimir.reset();
    exportar.reset();
    fn();
  };

  return (
    <section data-slot="vista-reporte" className="flex flex-col gap-section">
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <Button type="button" variant="ghost" size="sm" onClick={alVolver}>
          <ArrowLeft data-icon="inline-start" aria-hidden="true" />
          Volver a reportes
        </Button>
        {reporte && (
          <div className="ml-auto flex items-center gap-2">
            <Button type="button" variant="outline" disabled={exportar.isPending} onClick={accion(() => exportar.mutate())}>
              <Download data-icon="inline-start" aria-hidden="true" />
              {exportar.isPending ? 'Generando…' : 'Exportar PDF'}
            </Button>
            <Button type="button" disabled={imprimir.isPending} onClick={accion(() => imprimir.mutate())}>
              <Printer data-icon="inline-start" aria-hidden="true" />
              {imprimir.isPending ? 'Preparando…' : 'Imprimir'}
            </Button>
          </div>
        )}
      </div>

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {error && <Mensaje tono="error">{leerErrorApi(error).mensaje}</Mensaje>}

      <div data-slot="mesa-documento" className="rounded-xl bg-muted px-4 py-6 md:px-8 md:py-10 print:bg-transparent print:p-0">
        {reporte ? (
          <DocumentoImprimible
            tipo="Reporte financiero"
            numero={reporte.codigo}
            datos={[
              { etiqueta: 'Período', valor: `${dia(reporte.desde)} – ${dia(reporte.hasta)}` },
              { etiqueta: 'Tipo de período', valor: reporte.tipoPeriodo === 'MENSUAL' ? 'Mensual' : 'Semanal' },
              { etiqueta: 'Área de negocio', valor: reporte.area },
              { etiqueta: 'Generado', valor: new Date(reporte.fechaGeneracion).toLocaleString('es-PE') },
            ]}
            pie="Documento generado por SIGER a partir de los ingresos, gastos y pagos registrados en el período."
            className="mx-auto max-w-4xl rounded-lg p-6 shadow-md md:p-12 print:max-w-none print:p-0 print:shadow-none"
          >
            <ResumenReporte reporte={reporte} />
          </DocumentoImprimible>
        ) : (
          !detalle.isError && (
            <div role="status" className="mx-auto flex max-w-4xl flex-col gap-4 rounded-lg bg-card p-12 shadow-md">
              <span className="sr-only">Cargando reporte…</span>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-40 w-full" />
            </div>
          )
        )}
      </div>
    </section>
  );
}
