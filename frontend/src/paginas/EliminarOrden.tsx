import { useEffect, useState, type FormEvent } from 'react';
import { Campo, REJILLA } from '@/componentes/Campo';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { Acciones, SUPERFICIE, TituloSeccion } from '@/componentes/Panel';
import { Button } from '@/componentes/ui/button';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Textarea } from '@/componentes/ui/textarea';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { MensajeError, Sutil } from '../componentes/TallerComunes';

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
    <form className={SUPERFICIE} onSubmit={pedirConfirmacion} noValidate>
      <TituloSeccion>Eliminar orden de servicio</TituloSeccion>

      {!datos &&
        (error ? (
          <MensajeError error={error} />
        ) : (
          <p data-slot="texto" role="status" className="text-sm text-muted-foreground">Verificando la orden…</p>
        ))}

      {datos && (
        <>
          <p data-slot="texto" className="text-sm">
            <strong>{datos.resumen}</strong> <Sutil>(LBL-03)</Sutil>
          </p>
          <div className={REJILLA}>
            <Campo etiqueta={<>Motivo de eliminación <Sutil>(SEL-03)</Sutil></>}>
              <NativeSelect
                value={motivo}
                disabled={confirmando}
                aria-invalid={error?.campo === 'motivo'}
                onChange={(e) => setMotivo(e.target.value)}
              >
                <option value="">Seleccione…</option>
                {datos.motivos.map((m) => (
                  <option key={m.codigo} value={m.codigo}>
                    {m.etiqueta}
                  </option>
                ))}
              </NativeSelect>
            </Campo>
          </div>
          <Campo etiqueta={<>Observaciones (opcional) <Sutil>(INP-08)</Sutil></>}>
            <Textarea rows={2} maxLength={300} value={observaciones} disabled={confirmando} onChange={(e) => setObservaciones(e.target.value)} />
          </Campo>

          {error && <MensajeError error={error} />}

          <Acciones>
            <Button type="button" variant="outline" onClick={() => alCerrar()} disabled={eliminando}>
              Cancelar
            </Button>
            <Button type="submit" variant="destructive">
              Eliminar
            </Button>
          </Acciones>

          {/* LBL-04: confirmación antes de eliminar */}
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
        </>
      )}
      {!datos && (
        <Acciones>
          <Button type="button" variant="outline" onClick={() => alCerrar()}>
            Volver
          </Button>
        </Acciones>
      )}
    </form>
  );
}
