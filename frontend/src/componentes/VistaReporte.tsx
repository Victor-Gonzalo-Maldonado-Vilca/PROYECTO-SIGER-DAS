import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeftIcon, FileDownIcon, PrinterIcon } from 'lucide-react';
import { useEffect, useRef, type RefObject } from 'react';
import { toast } from 'sonner';
import { api, leerErrorApi } from '../api/cliente';
import type { ReporteCompleto } from '../tipos';
import { ResumenReporte } from './ResumenReporte';
import { Alerta } from '@/componentes/Alerta';
import { IconoSiger } from '@/componentes/IconoSiger';
import { Button } from '@/componentes/ui/button';
import { Skeleton } from '@/componentes/ui/skeleton';
import { Spinner } from '@/componentes/ui/spinner';
import { cn } from '@/lib/utils';
import { soles } from '@/lib/formato';
import { descargarArchivo, generarPdf } from '@/lib/pdf';

// ILA-0061 y ILA-0062: vista interna del reporte; Imprimir usa el diálogo del navegador y Exportar PDF descarga el archivo (S30).

export type AccionReporte = 'imprimir' | 'exportar';

const dia = (fecha: string) => fecha.split('-').reverse().join('/');
const PERIODO = { SEMANAL: 'Semanal', MENSUAL: 'Mensual' } as const;

// Distingue un fallo al armar el PDF en el navegador de un fallo del servidor.
class ErrorGeneracionPdf extends Error {}

interface VistaReporteProps {
  id: number;
  // Acción pedida desde el menú de la fila: se ejecuta en cuanto el documento está listo.
  accionInicial?: AccionReporte;
  alVolver: () => void;
}

export function VistaReporte({ id, accionInicial, alVolver }: VistaReporteProps) {
  const detalle = useQuery({
    queryKey: ['reportes', 'detalle', id],
    queryFn: async () => (await api.get<ReporteCompleto>(`/reportes/${id}`)).data,
  });
  const reporte = detalle.data;
  const hoja = useRef<HTMLElement>(null);

  // Genera el PDF, registra la exportación y descarga; MSG-143 solo aparece si todo terminó (S30).
  const exportar = useMutation({
    mutationFn: async () => {
      if (!hoja.current || !reporte) throw new ErrorGeneracionPdf();
      const archivo = await generarPdf(hoja.current).catch(() => {
        throw new ErrorGeneracionPdf();
      });
      const { data } = await api.post<{ mensaje: string; nombreArchivo?: string }>(`/reportes/${id}/pdf`);
      descargarArchivo(archivo, data.nombreArchivo ?? `${reporte.codigo}.pdf`);
      return data;
    },
    onSuccess: (r) => toast.success(r.mensaje), // MSG-143
  });
  const errorExportar = exportar.error
    ? exportar.error instanceof ErrorGeneracionPdf
      ? 'No se pudo generar el PDF. Inténtalo de nuevo.'
      : leerErrorApi(exportar.error).mensaje
    : null;

  // El navegador no informa si se imprimió o se canceló: Imprimir no registra ni avisa (S30).
  const ejecutar = (accion: AccionReporte) => (accion === 'imprimir' ? window.print() : exportar.mutate());

  const pendiente = useRef(accionInicial);
  // Sincroniza con la impresión del navegador y la descarga, que son externas a React.
  useEffect(() => {
    if (!reporte || !pendiente.current) return;
    const accion = pendiente.current;
    pendiente.current = undefined;
    ejecutar(accion);
  });

  return (
    <section className="flex flex-col gap-4">
      <div className="no-imprimir mx-auto flex w-full max-w-[210mm] flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" onClick={alVolver}>
          <ArrowLeftIcon data-icon="inline-start" />
          Volver a reportes
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={!reporte || exportar.isPending} onClick={() => ejecutar('exportar')}>
            {exportar.isPending ? <Spinner data-icon="inline-start" aria-hidden="true" /> : <FileDownIcon data-icon="inline-start" />}
            {exportar.isPending ? 'Generando PDF…' : 'Exportar PDF'}
          </Button>
          <Button disabled={!reporte || exportar.isPending} onClick={() => ejecutar('imprimir')}>
            <PrinterIcon data-icon="inline-start" />
            Imprimir
          </Button>
        </div>
      </div>

      {(detalle.error || errorExportar) && (
        <div className="no-imprimir mx-auto w-full max-w-[210mm]">
          <Alerta tono="error">{detalle.error ? leerErrorApi(detalle.error).mensaje : errorExportar}</Alerta>
        </div>
      )}

      {!reporte ? (
        detalle.isPending && <Skeleton className="mx-auto h-[600px] w-full max-w-[210mm] rounded-xl" />
      ) : (
        <DocumentoReporte reporte={reporte} hoja={hoja} />
      )}
    </section>
  );
}

// Hoja A4 siempre en tema claro: lo que se ve es lo que se imprime y lo que se captura para el PDF.
function DocumentoReporte({ reporte, hoja }: { reporte: ReporteCompleto; hoja: RefObject<HTMLElement> }) {
  const suma = (campo: 'ingresos' | 'egresos' | 'utilidad') => reporte.detalle.reduce((t, f) => t + Math.round(f[campo] * 100), 0) / 100;
  const ingresos = suma('ingresos');
  const utilidad = suma('utilidad');
  const margen = ingresos > 0 ? Math.round((utilidad / ingresos) * 1000) / 10 : null;
  const generado = new Date(reporte.fechaGeneracion).toLocaleString('es-PE', { dateStyle: 'long', timeStyle: 'short' });

  return (
    <article
      ref={hoja}
      aria-label={`Reporte financiero ${reporte.codigo}`}
      className="documento-imprimible hoja-clara mx-auto flex w-full max-w-[210mm] flex-col gap-8 rounded-xl border bg-background p-8 text-foreground shadow-[var(--sombra-md)] sm:p-12"
    >
      <header className="flex flex-wrap items-start justify-between gap-6 border-b pb-6">
        <div className="flex items-center gap-3">
          <IconoSiger className="size-10" />
          <div className="flex flex-col">
            <span className="text-lg font-semibold">SIGER</span>
            <span className="text-xs text-muted-foreground">Sistema de gestión del taller y la tienda</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1 text-right">
          <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Reporte financiero</span>
          <span className="text-xl font-semibold tabular-nums">{reporte.codigo}</span>
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        <Dato etiqueta="Período" valor={`${dia(reporte.desde)} – ${dia(reporte.hasta)}`} />
        <Dato etiqueta="Tipo" valor={PERIODO[reporte.tipoPeriodo]} />
        <Dato etiqueta="Área" valor={reporte.area} />
        <Dato etiqueta="Generado" valor={generado} />
      </dl>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Indicador etiqueta="Ingresos totales" valor={soles(ingresos)} />
        <Indicador etiqueta="Egresos totales" valor={soles(suma('egresos'))} />
        <Indicador
          etiqueta="Utilidad del período"
          valor={soles(utilidad)}
          detalle={margen === null ? undefined : `Margen ${margen.toLocaleString('es-PE')} %`}
          negativo={utilidad < 0}
        />
      </dl>

      <ResumenReporte reporte={reporte} />

      <footer className="flex flex-wrap justify-between gap-2 border-t pt-4 text-xs text-muted-foreground">
        <span>Generado por SIGER el {generado}</span>
        <span className="tabular-nums">{reporte.codigo}</span>
      </footer>
    </article>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{etiqueta}</dt>
      <dd className="text-sm font-medium tabular-nums">{valor}</dd>
    </div>
  );
}

function Indicador({ etiqueta, valor, detalle, negativo }: { etiqueta: string; valor: string; detalle?: string; negativo?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-lg bg-muted px-4 py-3">
      <dt className="text-xs font-medium text-muted-foreground">{etiqueta}</dt>
      <dd className={cn('text-xl font-semibold tabular-nums', negativo && 'text-destructive')}>{valor}</dd>
      {detalle && <dd className="text-xs text-muted-foreground tabular-nums">{detalle}</dd>}
    </div>
  );
}
