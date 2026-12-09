import { useEffect, useState, type FormEvent } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { Campo } from '@/componentes/Campo';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/componentes/ui/card';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Textarea } from '@/componentes/ui/textarea';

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

  const errorMotivo = error?.campo === 'motivo' ? `${error.codigo ? `${error.codigo}: ` : ''}${error.mensaje}` : undefined;

  return (
    <Card>
      <form onSubmit={pedirConfirmacion} noValidate className="flex flex-col gap-4">
        <CardHeader>
          <h2 className="text-base font-semibold">Eliminar orden de servicio</h2>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {!datos &&
            (error ? (
              <Alerta tono="error">
                {error.codigo && <strong>{error.codigo}: </strong>}
                {error.mensaje}
              </Alerta>
            ) : (
              <p className="text-sm text-muted-foreground">Verificando la orden…</p>
            ))}

          {datos && (
            <>
              <p>
                <strong>{datos.resumen}</strong> <span className="text-sm text-muted-foreground">(LBL-03)</span>
              </p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Campo id="eliminar-motivo" etiqueta="Motivo de eliminación (SEL-03)" error={errorMotivo}>
                  <NativeSelect value={motivo} disabled={confirmando} onChange={(e) => setMotivo(e.target.value)}>
                    <option value="">Seleccione…</option>
                    {datos.motivos.map((m) => (
                      <option key={m.codigo} value={m.codigo}>
                        {m.etiqueta}
                      </option>
                    ))}
                  </NativeSelect>
                </Campo>
              </div>
              <Campo id="eliminar-observaciones" etiqueta="Observaciones (opcional) (INP-08)">
                <Textarea rows={2} maxLength={300} value={observaciones} disabled={confirmando} onChange={(e) => setObservaciones(e.target.value)} />
              </Campo>

              {confirmando && (
                <Alerta tono="error">
                  <strong>LBL-04: </strong>
                  {datos.advertencia}
                </Alerta>
              )}
              {error && !errorMotivo && (
                <Alerta tono="error">
                  {error.codigo && <strong>{error.codigo}: </strong>}
                  {error.mensaje}
                </Alerta>
              )}
            </>
          )}
        </CardContent>

        <CardFooter>
          {datos ? (
            <>
              <Button type="button" variant="secondary" onClick={() => alCerrar()} disabled={eliminando}>
                Cancelar
              </Button>
              {confirmando ? (
                <Button type="button" variant="destructive" onClick={() => void eliminar()} disabled={eliminando}>
                  {eliminando ? 'Eliminando…' : 'Confirmar eliminación'}
                </Button>
              ) : (
                <Button type="submit" variant="destructive">
                  Eliminar
                </Button>
              )}
            </>
          ) : (
            <Button type="button" variant="secondary" onClick={() => alCerrar()}>
              Volver
            </Button>
          )}
        </CardFooter>
      </form>
    </Card>
  );
}
