import { ClipboardListIcon, PencilIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { Campo } from '@/componentes/Campo';
import { Dialogo } from '@/componentes/Dialogo';
import { DialogoDetalle } from '@/componentes/DialogoDetalle';
import { DialogoFormulario } from '@/componentes/DialogoFormulario';
import { EtiquetaEstado, type Tono } from '@/componentes/EtiquetaEstado';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Textarea } from '@/componentes/ui/textarea';

/**
 * INT-003 — Actualizar avance y estado de la orden (CU-TAL-03).
 * INP-01, INP-02, INP-04, INP-05, SEL-01, INP-06 editables · INP-03 placa solo lectura
 * · SEL-02 estado · BTN-01 Confirmar · BTN-02 Cancelar · LBL-01 / LBL-02 / LBL-03
 * · línea de tiempo de Tab_trazabilidad.
 */

interface Detalle {
  id: number;
  nroOrden: string;
  fechaRecepcion: string;
  estado: string;
  tipoServicio: string;
  descripcion: string;
  cliente: string;
  telefono: string | null;
  placa: string | null;
  modelo: string | null;
  color: string | null;
  version: number;
  editable: boolean;
  estadosPermitidos: string[];
  conformidad: { nroConformidad: string; fechaEmision: string } | null;
  historial: Array<{ estadoAnterior: string | null; estadoNuevo: string; usuario: string; fechaHora: string }>;
}

export const ESTADO_ORDEN: Record<string, string> = {
  RECEPCIONADO: 'Recepcionado',
  EN_PROCESO: 'En proceso',
  POR_ENTREGAR: 'Por entregar',
  FINALIZADO: 'Finalizado',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado',
};

// Tonos de DESIGN.md §8: Registrada gris, En proceso azul, Terminada verde, Anulada rojo.
export const TONO_ORDEN: Record<string, Tono> = {
  RECEPCIONADO: 'gris',
  EN_PROCESO: 'azul',
  POR_ENTREGAR: 'azul',
  FINALIZADO: 'verde',
  ENTREGADO: 'verde',
  CANCELADO: 'rojo',
};

const CAMPOS = ['nombresCliente', 'telefono', 'placa', 'color', 'modelo', 'tipoServicio', 'estado', 'descripcion'];
const SERVICIO_ORDEN: Record<string, string> = { MANTENIMIENTO: 'Mantenimiento', REPARACION: 'Reparación' };
const subtitulo = 'text-xs font-medium tracking-wide text-muted-foreground uppercase';
const textoError = (e: ErrorApi) => e.mensaje;

export default function EditarOrden({
  ordenId,
  alCerrar,
  soloLectura = false,
}: {
  ordenId: number;
  alCerrar: (mensaje?: string) => void;
  /** BTN-05 Ver detalle (ILA-0002): muestra la orden sin habilitar la edición. */
  soloLectura?: boolean;
}) {
  const [detalle, setDetalle] = useState<Detalle | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [error, setError] = useState<ErrorApi | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    setError(null);
    try {
      const d = (await api.get<Detalle>(`/ordenes/${ordenId}`)).data;
      setDetalle(d);
      setForm({
        nombresCliente: d.cliente,
        placa: d.placa ?? '',
        telefono: d.telefono ?? '',
        color: d.color ?? '',
        modelo: d.modelo ?? '',
        tipoServicio: d.tipoServicio,
        descripcion: d.descripcion,
        estado: d.estado,
      });
    } catch (err) {
      setError(leerErrorApi(err));
    }
  }, [ordenId]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const guardar = async () => {
    if (!detalle) return;
    setGuardando(true);
    setError(null);
    try {
      const r = await api.put<{ mensaje: string; nroOrden: string; estado: string }>(`/ordenes/${ordenId}`, {
        ...form,
        version: detalle.version, // bloqueo optimista
      });
      const texto = `${r.data.mensaje}: ${r.data.nroOrden} · Estado: ${ESTADO_ORDEN[r.data.estado] ?? r.data.estado}`;
      toast.success(texto);
      alCerrar(texto); // el padre solo recarga el listado
    } catch (err) {
      setError(leerErrorApi(err));
    } finally {
      setGuardando(false);
    }
  };

  if (!detalle) {
    return (
      <Dialogo
        icono={ClipboardListIcon}
        titulo="Orden de servicio"
        alCerrar={() => alCerrar()}
        pie={
          <Button variant="secondary" onClick={() => alCerrar()}>
            Volver
          </Button>
        }
      >
        {error ? <Alerta tono="error">{error.mensaje}</Alerta> : <p className="text-sm text-muted-foreground">Cargando la orden…</p>}
      </Dialogo>
    );
  }

  const bloqueado = !detalle.editable || soloLectura;
  const estado = (
    <EtiquetaEstado tono={TONO_ORDEN[detalle.estado] ?? 'gris'} punto>
      {ESTADO_ORDEN[detalle.estado]}
    </EtiquetaEstado>
  );
  const trazabilidad = (
    <section className="flex flex-col gap-3 border-t pt-4">
      {detalle.conformidad && (
        <p className="text-sm text-muted-foreground">
          Firma de conformidad: {detalle.conformidad.nroConformidad} · {new Date(detalle.conformidad.fechaEmision).toLocaleString('es-PE')}
        </p>
      )}
      <h3 className={subtitulo}>Historial de estados</h3>
      <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm">
        {detalle.historial.map((h, i) => (
          <li key={i}>
            <strong>{ESTADO_ORDEN[h.estadoNuevo] ?? h.estadoNuevo}</strong>
            {h.estadoAnterior && <span className="text-muted-foreground"> (desde {ESTADO_ORDEN[h.estadoAnterior] ?? h.estadoAnterior})</span>}
            <span className="text-muted-foreground">
              {' '}
              · {new Date(h.fechaHora).toLocaleString('es-PE')} · {h.usuario}
            </span>
          </li>
        ))}
        {detalle.historial.length === 0 && <li className="text-muted-foreground">Sin registros de trazabilidad.</li>}
      </ol>
    </section>
  );

  if (bloqueado) {
    return (
      <DialogoDetalle
        icono={ClipboardListIcon}
        titulo={`${soloLectura ? 'Detalle de la orden' : 'Orden'} ${detalle.nroOrden}`}
        estado={estado}
        ancho="extra"
        alCerrar={() => alCerrar()}
        secciones={[
          {
            titulo: 'Cliente',
            campos: [
              { etiqueta: 'Nombres', valor: detalle.cliente },
              { etiqueta: 'Teléfono', valor: detalle.telefono },
            ],
          },
          {
            titulo: 'Motocicleta',
            campos: [
              { etiqueta: 'Placa', valor: detalle.placa },
              { etiqueta: 'Color', valor: detalle.color },
              { etiqueta: 'Modelo', valor: detalle.modelo },
            ],
          },
          {
            titulo: 'Servicio y avance',
            campos: [
              { etiqueta: 'Tipo de servicio', valor: SERVICIO_ORDEN[detalle.tipoServicio] ?? detalle.tipoServicio },
              { etiqueta: 'Estado', valor: ESTADO_ORDEN[detalle.estado] ?? detalle.estado },
              { etiqueta: 'Descripción', valor: detalle.descripcion, completo: true },
            ],
          },
        ]}
      >
        {!detalle.editable && <Alerta tono="error">Órdenes en estado {ESTADO_ORDEN[detalle.estado]} no pueden editarse.</Alerta>}
        {trazabilidad}
      </DialogoDetalle>
    );
  }

  const errorDe = (nombre: string) => (error?.campo === nombre ? textoError(error) : undefined);
  const errorEnCampo = error?.campo !== undefined && CAMPOS.includes(error.campo);
  const campo = (nombre: string, etiqueta: string) => (
    <Campo id={`editar-${nombre}`} etiqueta={etiqueta} error={errorDe(nombre)}>
      <Input value={form[nombre] ?? ''} onChange={(e) => setForm({ ...form, [nombre]: e.target.value })} />
    </Campo>
  );
  const rejilla = 'grid gap-4 sm:grid-cols-2';

  return (
    <DialogoFormulario
      icono={PencilIcon}
      titulo={`Editar orden ${detalle.nroOrden}`}
      descripcion={<span className="inline-flex items-center gap-2">Estado actual: {estado}</span>}
      ancho="extra"
      alCerrar={() => alCerrar()}
      alEnviar={() => void guardar()}
      etiquetaEnviar="Confirmar"
      enviando={guardando}
      error={error && !errorEnCampo ? error.mensaje : null}
      accionesExtra={
        error?.codigo === 'ORDEN-MODIFICADA' && (
          <Button type="button" variant="secondary" onClick={() => void cargar()}>
            Recargar
          </Button>
        )
      }
    >
      <h3 className={subtitulo}>Cliente</h3>
      <div className={rejilla}>
        {campo('nombresCliente', 'Nombres')}
        {campo('telefono', 'Teléfono')}
      </div>

      <h3 className={subtitulo}>Motocicleta</h3>
      <div className={rejilla}>
        <Campo id="editar-placa" etiqueta={detalle.conformidad ? 'Placa (bloqueada por la firma)' : 'Placa'} error={errorDe('placa')}>
          <Input
            className="uppercase"
            value={form.placa ?? ''}
            disabled={detalle.conformidad !== null}
            onChange={(e) => setForm({ ...form, placa: e.target.value })}
          />
        </Campo>
        {campo('color', 'Color (opcional)')}
        {campo('modelo', 'Modelo (opcional)')}
      </div>

      <h3 className={subtitulo}>Servicio y avance</h3>
      <div className={rejilla}>
        <Campo id="editar-tipoServicio" etiqueta="Tipo de servicio" error={errorDe('tipoServicio')}>
          <NativeSelect value={form.tipoServicio} onChange={(e) => setForm({ ...form, tipoServicio: e.target.value })}>
            <option value="MANTENIMIENTO">Mantenimiento</option>
            <option value="REPARACION">Reparación</option>
          </NativeSelect>
        </Campo>
        <Campo id="editar-estado" etiqueta="Estado" error={errorDe('estado')}>
          <NativeSelect value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
            {detalle.estadosPermitidos.map((e) => (
              <option key={e} value={e}>
                {ESTADO_ORDEN[e] ?? e}
                {e === detalle.estado ? ' (actual)' : ''}
              </option>
            ))}
          </NativeSelect>
        </Campo>
      </div>
      <p className="text-sm text-muted-foreground">Finalizado se registra con la conformidad del cliente y Entregado al emitir el comprobante.</p>
      <Campo id="editar-descripcion" etiqueta="Descripción" error={errorDe('descripcion')}>
        <Textarea rows={3} maxLength={500} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
      </Campo>

      {trazabilidad}
    </DialogoFormulario>
  );
}
