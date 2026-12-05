import { useEffect, useState } from 'react';
import { Campo } from '@/componentes/Campo';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { FormSheet } from '@/componentes/SidePanel';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Textarea } from '@/componentes/ui/textarea';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { MensajeError } from '../componentes/TallerComunes';

/**
 * INT-004 — Eliminación de órdenes de servicio (ILA-0004).
 * LBL-03 resumen, SEL-03 motivo, INP-08 observaciones, LBL-04 confirmación,
 * BTN-04 Eliminar, BTN-02 Cancelar y MSG-31 a MSG-34, en panel lateral.
 */

interface Confirmacion {
  ordenId: number;
  nroOrden: string;
  resumen: string;
  advertencia: string;
  motivos: Array<{ codigo: string; etiqueta: string }>;
}

export default function EliminarOrden({ ordenId, alCerrar }: { ordenId: number; alCerrar: (mensaje?: string) => void }) {
  const [datos, setDatos] = useState<Confirmacion | null>(null);
  const [motivo, setMotivo] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState<ErrorApi | null>(null);
  const [eliminando, setEliminando] = useState(false);

  // Pasos 3 a 5: MSG-33 / MSG-34 bloquean antes de pedir el motivo.
  useEffect(() => {
    let vigente = true;
    api
      .get<Confirmacion>(`/ordenes/${ordenId}/eliminacion`)
      .then((r) => vigente && setDatos(r.data))
      .catch((err) => vigente && setError(leerErrorApi(err)));
    return () => {
      vigente = false;
    };
  }, [ordenId]);

  // Paso 5: BTN-04 muestra LBL-04; el motivo se valida al confirmar (MSG-32).
  const pedirConfirmacion = () => {
    setError(null);
    if (!motivo) {
      setError({ codigo: 'MSG-32', mensaje: 'Motivo de Eliminación no seleccionado', campo: 'motivo' });
      return;
    }
    setConfirmando(true);
  };

  const eliminar = async () => {
    setEliminando(true);
    setError(null);
    try {
      const r = await api.delete<{ mensaje: string; nroOrden: string }>(`/ordenes/${ordenId}`, { data: { motivo, observaciones } });
      alCerrar(`${r.data.mensaje}: ${r.data.nroOrden}`); // LBL-01
    } catch (err) {
      setError(leerErrorApi(err));
      setConfirmando(false);
    } finally {
      setEliminando(false);
    }
  };

  return (
    <>
      <FormSheet
        abierto
        titulo="Eliminar orden de servicio"
        descripcion={datos?.resumen}
        alCerrar={() => alCerrar()}
        alEnviar={pedirConfirmacion}
        etiquetaEnviar="Eliminar orden"
        ocupado={eliminando}
        enviarDeshabilitado={!datos}
      >
        {!datos &&
          (error ? (
            <MensajeError error={error} />
          ) : (
            <p data-slot="texto" role="status" className="text-sm text-muted-foreground">Verificando la orden…</p>
          ))}

        {datos && (
          <>
            <Campo etiqueta="Motivo de eliminación">
              <NativeSelect value={motivo} disabled={confirmando} aria-invalid={error?.campo === 'motivo'} onChange={(e) => setMotivo(e.target.value)}>
                <option value="">Seleccione…</option>
                {datos.motivos.map((m) => (
                  <option key={m.codigo} value={m.codigo}>
                    {m.etiqueta}
                  </option>
                ))}
              </NativeSelect>
            </Campo>
            <Campo etiqueta="Observaciones (opcional)">
              <Textarea rows={2} maxLength={300} value={observaciones} disabled={confirmando} onChange={(e) => setObservaciones(e.target.value)} />
            </Campo>

            {error && <MensajeError error={error} />}
          </>
        )}
      </FormSheet>

      {/* LBL-04: confirmación antes de eliminar */}
      {datos && (
        <ConfirmDialog
          abierto={confirmando}
          titulo="Eliminar orden de servicio"
          descripcion={
            <>
              <strong>LBL-04: </strong>
              {datos.advertencia}
            </>
          }
          textoConfirmar="Confirmar eliminación"
          textoOcupado="Eliminando…"
          ocupado={eliminando}
          destructivo
          alConfirmar={() => void eliminar()}
          alCancelar={() => alCerrar()}
        />
      )}
    </>
  );
}
