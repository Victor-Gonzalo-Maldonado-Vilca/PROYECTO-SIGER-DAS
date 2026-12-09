import type { ReporteGenerado } from '../tipos';
import { TablaMecanicos } from './TablaMecanicos';
import { TablaDatos } from '@/componentes/TablaDatos';
import { TableCell, TableRow } from '@/componentes/ui/table';

// ILA-0060: TBL-37, GRF-01 y TBL-38.

const soles = (n: number) => `S/ ${n.toFixed(2)}`;

// Barra de proporción con rol meter: composición local en tokens, sin <meter> del navegador.
export function BarraProporcion({ etiqueta, valor, maximo }: { etiqueta: string; valor: number; maximo: number }) {
  const ancho = maximo > 0 ? Math.min(100, Math.max(0, (valor / maximo) * 100)) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm tabular-nums">{etiqueta}</span>
      <div
        role="meter"
        aria-label={etiqueta}
        aria-valuemin={0}
        aria-valuemax={maximo}
        aria-valuenow={valor}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${ancho}%` }} />
      </div>
    </div>
  );
}

export function ResumenReporte({ reporte }: { reporte: Pick<ReporteGenerado, 'detalle' | 'rendimiento' | 'rendimientoActual'> }) {
  // Se suma en céntimos para no arrastrar error de coma flotante.
  const total = (campo: 'ingresos' | 'egresos' | 'utilidad') =>
    reporte.detalle.reduce((suma, f) => suma + Math.round(f[campo] * 100), 0) / 100;
  const areas = reporte.detalle.filter((f) => f.areaId !== null);
  const ingresos = total('ingresos');
  const derecha = 'text-right tabular-nums';

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h3 className="text-base font-semibold">Resumen por área</h3>
        <TablaDatos
          columnas={[
            'Área',
            { contenido: 'Ingresos', className: 'text-right' },
            { contenido: 'Egresos', className: 'text-right' },
            { contenido: 'Utilidad', className: 'text-right' },
          ]}
          filas={reporte.detalle.length}
          pie={
            <TableRow>
              <TableCell className="font-semibold">Total</TableCell>
              <TableCell className={`${derecha} font-semibold`}>{soles(ingresos)}</TableCell>
              <TableCell className={`${derecha} font-semibold`}>{soles(total('egresos'))}</TableCell>
              <TableCell className={`${derecha} font-semibold`}>{soles(total('utilidad'))}</TableCell>
            </TableRow>
          }
        >
          {reporte.detalle.map((f) => (
            <TableRow key={f.areaId ?? f.area}>
              <TableCell>{f.area}</TableCell>
              <TableCell className={derecha}>{soles(f.ingresos)}</TableCell>
              <TableCell className={derecha}>{soles(f.egresos)}</TableCell>
              <TableCell className={derecha}>{soles(f.utilidad)}</TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-base font-semibold">Comparativo de ingresos por área</h3>
        {ingresos === 0 ? (
          <p className="text-sm text-muted-foreground">No hay ingresos en el período del reporte.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {areas.map((f) => (
              <BarraProporcion
                key={f.areaId}
                etiqueta={`${f.area}: ${soles(f.ingresos)} (${Math.round((f.ingresos / ingresos) * 100)} %)`}
                valor={f.ingresos}
                maximo={ingresos}
              />
            ))}
          </div>
        )}
      </section>

      {reporte.rendimiento && (
        <section className="flex flex-col gap-3">
          <h3 className="text-base font-semibold">Rendimiento por mecánico</h3>
          {reporte.rendimientoActual && (
            <p className="text-sm text-muted-foreground">
              Este reporte no guardó el rendimiento: se muestra con los datos actuales.
            </p>
          )}
          <TablaMecanicos filas={reporte.rendimiento} />
        </section>
      )}
    </div>
  );
}
