import type { IngresoMecanico } from '../tipos';

// TBL-30 (ILA-0058) y TBL-38 (ILA-0060).
export function TablaMecanicos({ filas }: { filas: IngresoMecanico[] }) {
  return (
    <div className="tabla-scroll">
      <table>
        <thead>
          <tr>
            <th>Mecánico</th>
            <th>Servicios atendidos</th>
            <th>Monto</th>
          </tr>
        </thead>
        <tbody>
          {filas.length === 0 ? (
            <tr>
              <td colSpan={3} className="sutil">
                No hay ingresos de taller en el período.
              </td>
            </tr>
          ) : (
            filas.map((f) => (
              <tr key={f.empleadoId}>
                <td>{f.mecanico}</td>
                <td>{f.servicios}</td>
                <td>S/ {f.total.toFixed(2)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
