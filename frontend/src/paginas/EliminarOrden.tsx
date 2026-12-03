import { useEffect, useState, type FormEvent } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';

/**
 * INT-004 — Eliminación de órdenes de servicio (ILA-0004).
 * LBL-03 resumen · SEL-03 motivo · INP-08 observaciones · LBL-04 confirmación
 * · BTN-04 Eliminar · BTN-02 Cancelar · MSG-31 a MSG-34.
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
  const pedirConfirmacion = (e: FormEvent) => {
    e.preventDefault();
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
    <form className="tarjeta" onSubmit={pedirConfirmacion} noValidate>
      <div className="encabezado">
        <h3>Eliminar orden de servicio</h3>
      </div>

      {!datos && (error ? <p className="mensaje error">{error.codigo && <strong>{error.codigo}: </strong>}{error.mensaje}</p> : <p className="sutil">Verificando la orden…</p>)}

      {datos && (
        <>
          <p>
            <strong>{datos.resumen}</strong> <span className="sutil">(LBL-03)</span>
          </p>
          <div className="rejilla">
            <label className={error?.campo === 'motivo' ? 'invalido' : ''}>
              Motivo de eliminación <span className="sutil">(SEL-03)</span>
              <select value={motivo} disabled={confirmando} onChange={(e) => setMotivo(e.target.value)}>
                <option value="">Seleccione…</option>
                {datos.motivos.map((m) => (
                  <option key={m.codigo} value={m.codigo}>
                    {m.etiqueta}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="ancho">
            Observaciones (opcional) <span className="sutil">(INP-08)</span>
            <textarea rows={2} maxLength={300} value={observaciones} disabled={confirmando} onChange={(e) => setObservaciones(e.target.value)} />
          </label>

          {confirmando && (
            <p className="mensaje error" role="alert">
              <strong>LBL-04: </strong>
              {datos.advertencia}
            </p>
          )}
          {error && (
            <p className="mensaje error">
              {error.codigo && <strong>{error.codigo}: </strong>}
              {error.mensaje}
            </p>
          )}

          <div className="acciones">
            <button type="button" className="secundario" onClick={() => alCerrar()} disabled={eliminando}>
              Cancelar
            </button>
            {confirmando ? (
              <button type="button" onClick={() => void eliminar()} disabled={eliminando}>
                {eliminando ? 'Eliminando…' : 'Confirmar eliminación'}
              </button>
            ) : (
              <button type="submit">Eliminar</button>
            )}
          </div>
        </>
      )}
      {!datos && (
        <div className="acciones">
          <button type="button" className="secundario" onClick={() => alCerrar()}>
            Volver
          </button>
        </div>
      )}
    </form>
  );
}
