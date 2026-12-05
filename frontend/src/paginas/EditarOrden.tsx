import { useCallback, useEffect, useState } from 'react';
import { Campo } from '@/componentes/Campo';
import { Codigo } from '@/componentes/celdas';
import { FormSection } from '@/componentes/FormSection';
import { Mensaje } from '@/componentes/Mensaje';
import { DetailList, DetailSheet, FormSheet } from '@/componentes/SidePanel';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Textarea } from '@/componentes/ui/textarea';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { MensajeError, PanelEspera } from '../componentes/TallerComunes';

/**
 * INT-003 — Actualizar avance y estado de la orden (CU-TAL-03).
 * Datos editables en panel lateral (INP-01, 02, 04, 05, SEL-01, INP-06), placa bloqueada con firma,
 * SEL-02 estado, BTN-01 Confirmar, BTN-02 Cancelar, LBL-01 / LBL-02 / LBL-03 y línea de tiempo de trazabilidad.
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

const SERVICIO: Record<string, string> = { MANTENIMIENTO: 'Mantenimiento', REPARACION: 'Reparación' };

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
      alCerrar(`${r.data.mensaje}: ${r.data.nroOrden}. Estado: ${ESTADO_ORDEN[r.data.estado] ?? r.data.estado}`);
    } catch (err) {
      setError(leerErrorApi(err));
    } finally {
      setGuardando(false);
    }
  };

  if (!detalle) {
    return <PanelEspera titulo={soloLectura ? 'Detalle de la orden' : 'Editar orden'} error={error} texto="Cargando la orden…" alVolver={() => alCerrar()} />;
  }

  const bloqueado = !detalle.editable || soloLectura;
  const titulo = `${soloLectura ? 'Detalle de la orden' : 'Editar orden'} ${detalle.nroOrden}`;

  const historial = (
    <section className="flex flex-col gap-2">
      <h3 data-slot="titulo-bloque" className="text-base font-semibold">Historial de estados</h3>
      {detalle.historial.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin registros de trazabilidad.</p>
      ) : (
        <ol data-slot="historial" className="flex flex-col divide-y rounded-md border text-sm">
          {detalle.historial.map((h, i) => (
            <li key={i} className="flex flex-col gap-0.5 px-3 py-2">
              <span className="font-medium">
                {ESTADO_ORDEN[h.estadoNuevo] ?? h.estadoNuevo}
                {h.estadoAnterior && <span className="font-normal text-muted-foreground"> (desde {ESTADO_ORDEN[h.estadoAnterior] ?? h.estadoAnterior})</span>}
              </span>
              <span className="text-aux text-muted-foreground">
                {new Date(h.fechaHora).toLocaleString('es-PE')}, {h.usuario}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );

  const firma = detalle.conformidad && (
    <p data-slot="texto" className="text-aux text-muted-foreground">
      Firma de conformidad {detalle.conformidad.nroConformidad}, {new Date(detalle.conformidad.fechaEmision).toLocaleString('es-PE')}
    </p>
  );

  const aviso = !detalle.editable && <Mensaje tono="error">Órdenes en estado {ESTADO_ORDEN[detalle.estado]} no pueden editarse.</Mensaje>;

  if (bloqueado) {
    return (
      <DetailSheet
        abierto
        ancho="lg"
        titulo={titulo}
        descripcion={<StatusBadge estado={detalle.estado}>{ESTADO_ORDEN[detalle.estado]}</StatusBadge>}
        alCerrar={() => alCerrar()}
      >
        {aviso}
        <DetailList
          datos={[
            { etiqueta: 'Cliente', valor: detalle.cliente },
            { etiqueta: 'Teléfono', valor: detalle.telefono },
            { etiqueta: 'Placa', valor: detalle.placa ? <Codigo>{detalle.placa}</Codigo> : '—' },
            { etiqueta: 'Color', valor: detalle.color },
            { etiqueta: 'Modelo', valor: detalle.modelo },
            { etiqueta: 'Tipo de servicio', valor: SERVICIO[detalle.tipoServicio] ?? detalle.tipoServicio },
            { etiqueta: 'Descripción', valor: detalle.descripcion },
            { etiqueta: 'Recepción', valor: new Date(detalle.fechaRecepcion).toLocaleString('es-PE') },
          ]}
        />
        {firma}
        {historial}
      </DetailSheet>
    );
  }

  const campo = (nombre: string, etiqueta: string) => (
    <Campo etiqueta={etiqueta}>
      <Input value={form[nombre] ?? ''} aria-invalid={error?.campo === nombre} onChange={(e) => setForm({ ...form, [nombre]: e.target.value })} />
    </Campo>
  );

  return (
    <FormSheet
      abierto
      ancho="lg"
      titulo={titulo}
      descripcion={<StatusBadge estado={detalle.estado}>{ESTADO_ORDEN[detalle.estado]}</StatusBadge>}
      alCerrar={() => alCerrar()}
      alEnviar={() => void guardar()}
      etiquetaEnviar="Confirmar cambios"
      ocupado={guardando}
    >
      <FormSection titulo="Cliente" className="lg:grid-cols-2">
        {campo('nombresCliente', 'Nombres')}
        {campo('telefono', 'Teléfono')}
      </FormSection>

      <FormSection titulo="Motocicleta" className="lg:grid-cols-2">
        <Campo etiqueta="Placa" ayuda={detalle.conformidad ? 'Bloqueada por la firma de conformidad' : undefined}>
          <Input
            className="uppercase"
            value={form.placa ?? ''}
            disabled={detalle.conformidad !== null}
            aria-invalid={error?.campo === 'placa'}
            onChange={(e) => setForm({ ...form, placa: e.target.value })}
          />
        </Campo>
        {campo('color', 'Color (opcional)')}
        {campo('modelo', 'Modelo (opcional)')}
      </FormSection>

      <FormSection titulo="Servicio y avance" className="lg:grid-cols-2">
        <Campo etiqueta="Tipo de servicio">
          <NativeSelect value={form.tipoServicio} aria-invalid={error?.campo === 'tipoServicio'} onChange={(e) => setForm({ ...form, tipoServicio: e.target.value })}>
            <option value="MANTENIMIENTO">Mantenimiento</option>
            <option value="REPARACION">Reparación</option>
          </NativeSelect>
        </Campo>
        <Campo etiqueta="Estado" ayuda="Finalizado se registra con la conformidad del cliente y Entregado al emitir el comprobante.">
          <NativeSelect value={form.estado} aria-invalid={error?.campo === 'estado'} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
            {detalle.estadosPermitidos.map((e) => (
              <option key={e} value={e}>
                {ESTADO_ORDEN[e] ?? e}
                {e === detalle.estado ? ' (actual)' : ''}
              </option>
            ))}
          </NativeSelect>
        </Campo>
        <Campo className="sm:col-span-2 lg:col-span-2" etiqueta="Descripción">
          <Textarea
            rows={3}
            maxLength={500}
            value={form.descripcion}
            aria-invalid={error?.campo === 'descripcion'}
            onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
          />
        </Campo>
      </FormSection>

      {error && (
        <MensajeError error={error}>
          {error.codigo === 'ORDEN-MODIFICADA' && (
            <Button type="button" variant="outline" size="sm" className="ml-3" onClick={() => void cargar()}>
              Recargar
            </Button>
          )}
        </MensajeError>
      )}

      {firma}
      {historial}
    </FormSheet>
  );
}
