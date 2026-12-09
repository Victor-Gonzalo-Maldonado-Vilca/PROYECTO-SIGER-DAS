import { Trash2Icon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { Campo } from '@/componentes/Campo';
import { Dialogo } from '@/componentes/Dialogo';
import { DialogoConfirmacion } from '@/componentes/DialogoConfirmacion';
import { Button } from '@/componentes/ui/button';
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

const TITULO = 'Eliminar orden de servicio';

export default function EliminarOrden({ ordenId, alCerrar }: { ordenId: number; alCerrar: (mensaje?: string) => void }) {
  const [datos, setDatos] = useState<Confirmacion | null>(null);
  const [motivo, setMotivo] = useState('');
  const [observaciones, setObservaciones] = useState('');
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

  // Paso 5: el diálogo es la confirmación (LBL-04); el motivo se valida al confirmar (MSG-32).
  const eliminar = async () => {
    setError(null);
    if (!motivo) {
      setError({ codigo: 'MSG-32', mensaje: 'Motivo de Eliminación no seleccionado', campo: 'motivo' });
      return;
    }
    setEliminando(true);
    try {
      const r = await api.delete<{ mensaje: string; nroOrden: string }>(`/ordenes/${ordenId}`, { data: { motivo, observaciones } });
      const texto = `${r.data.mensaje}: ${r.data.nroOrden}`; // LBL-01
      toast.success(texto);
      alCerrar(texto); // el padre solo recarga el listado
    } catch (err) {
      setError(leerErrorApi(err));
    } finally {
      setEliminando(false);
    }
  };

  if (!datos) {
    return (
      <Dialogo
        icono={Trash2Icon}
        titulo={TITULO}
        alCerrar={() => alCerrar()}
        pie={
          <Button variant="secondary" onClick={() => alCerrar()}>
            Volver
          </Button>
        }
      >
        {error ? <Alerta tono="error">{error.mensaje}</Alerta> : <p className="text-sm text-muted-foreground">Verificando la orden…</p>}
      </Dialogo>
    );
  }

  const errorMotivo = error?.campo === 'motivo' ? error.mensaje : undefined;

  return (
    <DialogoConfirmacion
      titulo={TITULO}
      descripcion={datos.advertencia}
      procesando={eliminando}
      error={error && !errorMotivo ? error.mensaje : null}
      alConfirmar={() => void eliminar()}
      alCerrar={() => alCerrar()}
    >
      <p>
        <strong>{datos.resumen}</strong>
      </p>
      <Campo id="eliminar-motivo" etiqueta="Motivo de eliminación" error={errorMotivo}>
        <NativeSelect value={motivo} onChange={(e) => setMotivo(e.target.value)}>
          <option value="">Seleccione…</option>
          {datos.motivos.map((m) => (
            <option key={m.codigo} value={m.codigo}>
              {m.etiqueta}
            </option>
          ))}
        </NativeSelect>
      </Campo>
      <Campo id="eliminar-observaciones" etiqueta="Observaciones (opcional)">
        <Textarea rows={2} maxLength={300} value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />
      </Campo>
    </DialogoConfirmacion>
  );
}
