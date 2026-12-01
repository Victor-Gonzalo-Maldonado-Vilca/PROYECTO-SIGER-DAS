import type { ReporteGenerado } from '../tipos';
import { TablaMecanicos } from './TablaMecanicos';

// ILA-0060: TBL-37, GRF-01 y TBL-38.

const soles = (n: number) => `S/ ${n.toFixed(2)}`;

export function ResumenReporte({ reporte }: { reporte: Pick<ReporteGenerado, 'detalle' | 'rendimiento' | 'rendimientoActual'> }) {
  // Se suma en céntimos para no arrastrar error de coma flotante.
  const total = (campo: 'ingresos' | 'egresos' | 'utilidad') =>
    reporte.detalle.reduce((suma, f) => suma + Math.round(f[campo] * 100), 0) / 100;
  const areas = reporte.detalle.filter((f) => f.areaId !== null);
  const ingresos = total('ingresos');

  return (
    <>
      <h3>Resumen por área</h3>
      <div className="tabla-scroll">
        <table>
          <thead>
            <tr>
              <th>Área</th>
              <th>Ingresos</th>
              <th>Egresos</th>
              <th>Utilidad</th>
            </tr>
          </thead>
          <tbody>
            {reporte.detalle.map((f) => (
              <tr key={f.areaId ?? f.area}>
                <td>{f.area}</td>
                <td>{soles(f.ingresos)}</td>
                <td>{soles(f.egresos)}</td>
                <td>{soles(f.utilidad)}</td>
              </tr>
            ))}
            <tr>
              <th>Total</th>
              <th>{soles(ingresos)}</th>
              <th>{soles(total('egresos'))}</th>
              <th>{soles(total('utilidad'))}</th>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>Comparativo de ingresos por área</h3>
      {ingresos === 0 ? (
        <p className="sutil">No hay ingresos en el período del reporte.</p>
      ) : (
        <div className="rejilla">
          {areas.map((f) => (
            <label key={f.areaId}>
              {f.area}: {soles(f.ingresos)} ({Math.round((f.ingresos / ingresos) * 100)} %)
              <meter min={0} max={ingresos} value={f.ingresos} />
            </label>
          ))}
        </div>
      )}

      {reporte.rendimiento && (
        <>
          <h3>Rendimiento por mecánico</h3>
          {reporte.rendimientoActual && (
            <p className="sutil">Este reporte no guardó el rendimiento: se muestra con los datos actuales.</p>
          )}
          <TablaMecanicos filas={reporte.rendimiento} />
        </>
      )}
    </>
  );
}
