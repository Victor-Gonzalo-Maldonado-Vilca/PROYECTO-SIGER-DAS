import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Campo, REJILLA } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { Acciones, SUPERFICIE, TituloSeccion } from '@/componentes/Panel';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Textarea } from '@/componentes/ui/textarea';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { MensajeError, PanelEspera, Sutil, TituloBloque } from '../componentes/TallerComunes';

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

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (!detalle) return;
    setGuardando(true);
    setError(null);
    try {
      const r = await api.put<{ mensaje: string; nroOrden: string; estado: string }>(`/ordenes/${ordenId}`, {
        ...form,
        version: detalle.version, // bloqueo optimista
      });
      alCerrar(`${r.data.mensaje}: ${r.data.nroOrden} · Estado: ${ESTADO_ORDEN[r.data.estado] ?? r.data.estado}`);
    } catch (err) {
      setError(leerErrorApi(err));
    } finally {
      setGuardando(false);
    }
  };

  if (!detalle) {
    return <PanelEspera error={error} texto="Cargando la orden…" alVolver={() => alCerrar()} />;
  }

  const bloqueado = !detalle.editable || soloLectura;
  const campo = (nombre: string, etiqueta: string, codigo: string) => (
    <Campo etiqueta={<>{etiqueta} <Sutil>({codigo})</Sutil></>}>
      <Input
        value={form[nombre] ?? ''}
        disabled={bloqueado}
        aria-invalid={error?.campo === nombre}
        onChange={(e) => setForm({ ...form, [nombre]: e.target.value })}
      />
    </Campo>
  );

  return (
    <form className={SUPERFICIE} onSubmit={guardar} noValidate>
      <TituloSeccion acciones={<StatusBadge estado={detalle.estado}>{ESTADO_ORDEN[detalle.estado]}</StatusBadge>}>
        {soloLectura ? 'Detalle de la orden' : 'Editar orden'} {detalle.nroOrden}
      </TituloSeccion>

      {!detalle.editable && (
        <Mensaje tono="error">Órdenes en estado {ESTADO_ORDEN[detalle.estado]} no pueden editarse.</Mensaje>
      )}

      <TituloBloque>Cliente</TituloBloque>
      <div className={REJILLA}>
        {campo('nombresCliente', 'Nombres', 'INP-01')}
        {campo('telefono', 'Teléfono', 'INP-02')}
      </div>

      <TituloBloque>Motocicleta</TituloBloque>
      <div className={REJILLA}>
        <Campo etiqueta={<>Placa <Sutil>(INP-03{detalle.conformidad ? ', bloqueada por la firma' : ''})</Sutil></>}>
          <Input
            className="uppercase"
            value={form.placa ?? ''}
            disabled={bloqueado || detalle.conformidad !== null}
            aria-invalid={error?.campo === 'placa'}
            onChange={(e) => setForm({ ...form, placa: e.target.value })}
          />
        </Campo>
        {campo('color', 'Color (opcional)', 'INP-04')}
        {campo('modelo', 'Modelo (opcional)', 'INP-05')}
      </div>

      <TituloBloque>Servicio y avance</TituloBloque>
      <div className={REJILLA}>
        <Campo etiqueta={<>Tipo de servicio <Sutil>(SEL-01)</Sutil></>}>
          <NativeSelect
            value={form.tipoServicio}
            disabled={bloqueado}
            aria-invalid={error?.campo === 'tipoServicio'}
            onChange={(e) => setForm({ ...form, tipoServicio: e.target.value })}
          >
            <option value="MANTENIMIENTO">Mantenimiento</option>
            <option value="REPARACION">Reparación</option>
          </NativeSelect>
        </Campo>
        <Campo etiqueta={<>Estado <Sutil>(SEL-02)</Sutil></>}>
          <NativeSelect
            value={form.estado}
            disabled={bloqueado}
            aria-invalid={error?.campo === 'estado'}
            onChange={(e) => setForm({ ...form, estado: e.target.value })}
          >
            {detalle.estadosPermitidos.map((e) => (
              <option key={e} value={e}>
                {ESTADO_ORDEN[e] ?? e}
                {e === detalle.estado ? ' (actual)' : ''}
              </option>
            ))}
          </NativeSelect>
        </Campo>
      </div>
      <p data-slot="texto" className="text-aux text-muted-foreground">
        Finalizado se registra con la conformidad del cliente y Entregado al emitir el comprobante.
      </p>
      <Campo etiqueta={<>Descripción <Sutil>(INP-06)</Sutil></>}>
        <Textarea
          rows={3}
          maxLength={500}
          value={form.descripcion}
          disabled={bloqueado}
          aria-invalid={error?.campo === 'descripcion'}
          onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
        />
      </Campo>

      {error && (
        <MensajeError error={error}>
          {error.codigo === 'ORDEN-MODIFICADA' && (
            <Button type="button" variant="outline" size="sm" className="ml-3" onClick={() => void cargar()}>
              Recargar
            </Button>
          )}
        </MensajeError>
      )}

      <Acciones>
        <Button type="button" variant="outline" onClick={() => alCerrar()} disabled={guardando}>
          {bloqueado ? 'Volver' : 'Cancelar'}
        </Button>
        {!bloqueado && (
          <Button type="submit" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Confirmar'}
          </Button>
        )}
      </Acciones>

      {detalle.conformidad && (
        <p data-slot="texto" className="text-aux text-muted-foreground">
          Firma de conformidad: {detalle.conformidad.nroConformidad} · {new Date(detalle.conformidad.fechaEmision).toLocaleString('es-PE')}
        </p>
      )}

      <TituloBloque>Historial de estados</TituloBloque>
      <ol data-slot="historial" className="flex list-decimal flex-col gap-1.5 pl-5 text-sm">
        {detalle.historial.map((h, i) => (
          <li key={i}>
            <strong>{ESTADO_ORDEN[h.estadoNuevo] ?? h.estadoNuevo}</strong>
            {h.estadoAnterior && <Sutil> (desde {ESTADO_ORDEN[h.estadoAnterior] ?? h.estadoAnterior})</Sutil>}
            <Sutil>
              {' '}
              · {new Date(h.fechaHora).toLocaleString('es-PE')} · {h.usuario}
            </Sutil>
          </li>
        ))}
        {detalle.historial.length === 0 && <li className="text-muted-foreground">Sin registros de trazabilidad.</li>}
      </ol>
    </form>
  );
}
