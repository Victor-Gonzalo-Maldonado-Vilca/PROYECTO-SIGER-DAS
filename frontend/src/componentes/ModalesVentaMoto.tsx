import { useState } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import type { EstadoVenta, FilaVentaMoto } from '../tipos';
import { Alerta } from '@/componentes/Alerta';
import { Dialogo } from '@/componentes/Dialogo';
import { Button } from '@/componentes/ui/button';
import { Spinner } from '@/componentes/ui/spinner';

const ETIQUETA_ESTADO: Record<EstadoVenta, string> = {
  SIN_CLIENTE: 'Sin cliente',
  CON_CLIENTE: 'Con cliente',
  COMPROBANTE_EMITIDO: 'Comprobante emitido',
};

// ILA-0013: MOD-02 (modal) de solo lectura; BTN-02 Cerrar.
export function ModalDetalleVenta({ venta, cerrar }: { venta: FilaVentaMoto; cerrar: () => void }) {
  const filas: Array<[string, string]> = [
    ['N.° de venta', venta.nroVenta],
    ['Marca', venta.marca],
    ['Modelo', venta.modelo],
    ['Año', String(venta.anio)],
    ['Color', venta.color],
    ['N.° de motor', venta.numeroMotor],
    ['N.° de chasis', venta.numeroChasis],
    ['Cliente', venta.cliente ?? '—'],
    ['Fecha de venta', new Date(venta.fecha).toLocaleString('es-PE')],
    ['Estado', ETIQUETA_ESTADO[venta.estado]],
  ];
  return (
    <Dialogo titulo="Detalle de venta de moto" alCerrar={cerrar} pie={<Button onClick={cerrar}>Cerrar</Button>}>
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[max-content_1fr]">
        {filas.map(([etiqueta, valor]) => (
          <div key={etiqueta} className="contents">
            <dt className="font-medium text-muted-foreground">{etiqueta}</dt>
            <dd className="break-words">{valor}</dd>
          </div>
        ))}
      </dl>
    </Dialogo>
  );
}

// ILA-0015: MOD-03 (modal) con LBL-04. BTN-29 Confirmar y BTN-02 Cancelar.
export function ModalEliminarVenta({
  advertencia,
  ventaId,
  alEliminar,
  cancelar,
}: {
  advertencia: string;
  ventaId: number;
  alEliminar: (mensaje: string) => void;
  cancelar: () => void;
}) {
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState<ErrorApi | null>(null);

  const confirmar = async () => {
    setEliminando(true);
    setError(null);
    try {
      const r = await api.delete<{ mensaje: string }>(`/ventas-moto/${ventaId}`);
      alEliminar(r.data.mensaje); // MSG-53
    } catch (err) {
      setError(leerErrorApi(err)); // p. ej. MSG-51 si otro usuario emitió el comprobante mientras tanto
      setEliminando(false);
    }
  };

  return (
    <Dialogo
      titulo="Confirmar eliminación"
      alCerrar={cancelar}
      pie={
        <>
          <Button variant="secondary" onClick={cancelar} disabled={eliminando}>
            {error ? 'Cerrar' : 'Cancelar'}
          </Button>
          {!error && (
            <Button variant="destructive" onClick={() => void confirmar()} disabled={eliminando}>
              {eliminando && <Spinner />}
              {eliminando ? 'Eliminando…' : 'Confirmar'}
            </Button>
          )}
        </>
      }
    >
      <p className="text-sm">{advertencia}</p>
      {error && (
        <Alerta tono="error">
          {error.codigo && <strong>{error.codigo}: </strong>}
          {error.mensaje}
        </Alerta>
      )}
    </Dialogo>
  );
}
