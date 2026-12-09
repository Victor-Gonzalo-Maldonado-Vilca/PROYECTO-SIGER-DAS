import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { Campo } from '@/componentes/Campo';
import { EtiquetaEstado, type Tono } from '@/componentes/EtiquetaEstado';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/componentes/ui/card';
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
const textoError = (e: ErrorApi) => (e.codigo ? `${e.codigo}: ${e.mensaje}` : e.mensaje);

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
    return (
      <Card>
        <CardContent className="flex flex-col gap-3">
          {error ? <Alerta tono="error">{error.mensaje}</Alerta> : <p className="text-sm text-muted-foreground">Cargando la orden…</p>}
          <div>
            <Button variant="secondary" onClick={() => alCerrar()}>
              Volver
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const bloqueado = !detalle.editable || soloLectura;
  const errorDe = (nombre: string) => (error?.campo === nombre ? textoError(error) : undefined);
  const errorEnCampo = error?.campo !== undefined && CAMPOS.includes(error.campo);
  const campo = (nombre: string, etiqueta: string, codigo: string) => (
    <Campo id={`editar-${nombre}`} etiqueta={`${etiqueta} (${codigo})`} error={errorDe(nombre)}>
      <Input value={form[nombre] ?? ''} disabled={bloqueado} onChange={(e) => setForm({ ...form, [nombre]: e.target.value })} />
    </Campo>
  );
  const subtitulo = 'text-xs font-medium tracking-wide text-muted-foreground uppercase';
  const rejilla = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <Card>
      <form onSubmit={guardar} noValidate className="flex flex-col gap-4">
        <CardHeader>
          <h2 className="text-base font-semibold">
            {soloLectura ? 'Detalle de la orden' : 'Editar orden'} {detalle.nroOrden}
          </h2>
          <EtiquetaEstado tono={TONO_ORDEN[detalle.estado] ?? 'gris'} punto>
            {ESTADO_ORDEN[detalle.estado]}
          </EtiquetaEstado>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {!detalle.editable && <Alerta tono="error">Órdenes en estado {ESTADO_ORDEN[detalle.estado]} no pueden editarse.</Alerta>}

          <h3 className={subtitulo}>Cliente</h3>
          <div className={rejilla}>
            {campo('nombresCliente', 'Nombres', 'INP-01')}
            {campo('telefono', 'Teléfono', 'INP-02')}
          </div>

          <h3 className={subtitulo}>Motocicleta</h3>
          <div className={rejilla}>
            <Campo
              id="editar-placa"
              etiqueta={`Placa (INP-03${detalle.conformidad ? ', bloqueada por la firma' : ''})`}
              error={errorDe('placa')}
            >
              <Input
                className="uppercase"
                value={form.placa ?? ''}
                disabled={bloqueado || detalle.conformidad !== null}
                onChange={(e) => setForm({ ...form, placa: e.target.value })}
              />
            </Campo>
            {campo('color', 'Color (opcional)', 'INP-04')}
            {campo('modelo', 'Modelo (opcional)', 'INP-05')}
          </div>

          <h3 className={subtitulo}>Servicio y avance</h3>
          <div className={rejilla}>
            <Campo id="editar-tipoServicio" etiqueta="Tipo de servicio (SEL-01)" error={errorDe('tipoServicio')}>
              <NativeSelect value={form.tipoServicio} disabled={bloqueado} onChange={(e) => setForm({ ...form, tipoServicio: e.target.value })}>
                <option value="MANTENIMIENTO">Mantenimiento</option>
                <option value="REPARACION">Reparación</option>
              </NativeSelect>
            </Campo>
            <Campo id="editar-estado" etiqueta="Estado (SEL-02)" error={errorDe('estado')}>
              <NativeSelect value={form.estado} disabled={bloqueado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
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
          <Campo id="editar-descripcion" etiqueta="Descripción (INP-06)" error={errorDe('descripcion')}>
            <Textarea
              rows={3}
              maxLength={500}
              value={form.descripcion}
              disabled={bloqueado}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
            />
          </Campo>

          {error && !errorEnCampo && (
            <Alerta tono="error">
              {error.codigo && <strong>{error.codigo}: </strong>}
              {error.mensaje}
              {error.codigo === 'ORDEN-MODIFICADA' && (
                <Button type="button" variant="secondary" size="sm" className="ml-3" onClick={() => void cargar()}>
                  Recargar
                </Button>
              )}
            </Alerta>
          )}
        </CardContent>

        <CardFooter>
          <Button type="button" variant="secondary" onClick={() => alCerrar()} disabled={guardando}>
            {bloqueado ? 'Volver' : 'Cancelar'}
          </Button>
          {!bloqueado && (
            <Button type="submit" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Confirmar'}
            </Button>
          )}
        </CardFooter>

        <CardContent className="flex flex-col gap-3">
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
        </CardContent>
      </form>
    </Card>
  );
}
