import { useCallback, useEffect, useState } from 'react';
import { Link2Icon } from 'lucide-react';
import { toast } from 'sonner';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { ESTADO_ORDEN } from './EditarOrden';
import { Alerta } from '@/componentes/Alerta';
import { Campo } from '@/componentes/Campo';
import { DialogoConfirmacion } from '@/componentes/DialogoConfirmacion';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { EtiquetaEstado, type Tono } from '@/componentes/EtiquetaEstado';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/componentes/ui/card';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Spinner } from '@/componentes/ui/spinner';
import { TableCell, TableHead, TableRow } from '@/componentes/ui/table';

/**
 * INT-007 — Vincular repuestos y servicios con el comprobante de pago
 * (ILA-0007, EDU-0002, CU-TAL-08). Solo el Administrador (ACT-0001).
 * SEL-04 orden Finalizado · TBL-05 cliente · TBL-06 vehículo · TBL-07 servicios
 * · TBL-02 repuestos · BTN-10 Vincular comprobante · LBL-05 comprobante
 * · BTN-11 Confirmar vinculación · BTN-02 Cancelar vinculación · LBL-01 / LBL-02.
 */

interface OrdenPorVincular {
  id: number;
  nroOrden: string;
  cliente: string;
  placa: string | null;
  comprobanteEmitido: boolean;
}

interface Comprobante {
  id: number;
  tipo: string;
  numeroCompleto: string;
  fechaEmision: string;
  estado: string;
  cliente: { tipoDocumento: string; numeroDocumento: string; nombre: string };
  items: Array<{ descripcion: string; cantidad: number; importe: number }>;
  subtotal: number;
  igv: number;
  total: number;
}

interface Detalle {
  orden: { id: number; nroOrden: string; estado: string; comprobanteId: number | null; fechaVinculacion: string | null };
  cliente: { nombre: string; tipoDocumento: string | null; numeroDocumento: string | null; telefono: string | null };
  vehiculo: { placa: string | null; modelo: string | null; color: string | null };
  servicios: Array<{ descripcion: string; cantidad: number; subtotal: number }>;
  repuestos: Array<{ productoId: number; codigo: string; nombre: string; cantidad: number; precioUnitario: number; subtotal: number }>;
  bloqueo: { codigo: string; mensaje: string } | null;
  comprobante: Comprobante | null;
}

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const TIPO: Record<string, string> = { BOLETA: 'Boleta de venta electrónica', FACTURA: 'Factura electrónica' };

// Tono por estado de la orden de servicio (DESIGN.md §8); Por entregar y Entregado no figuran allí.
const TONO_ORDEN: Record<string, Tono> = {
  RECEPCIONADO: 'gris',
  EN_PROCESO: 'azul',
  POR_ENTREGAR: 'morado',
  FINALIZADO: 'verde',
  ENTREGADO: 'verde',
  CANCELADO: 'rojo',
};

// Tabla de importes del comprobante: la misma en la vista previa y en el comprobante ya vinculado.
function TablaComprobante({ documento, etiquetaTotal }: { documento: Comprobante; etiquetaTotal: string }) {
  return (
    <TablaDatos
      columnas={['Descripción', 'Cantidad', { contenido: 'Importe', className: 'text-right' }]}
      filas={documento.items.length}
      pie={
        <>
          <TableRow>
            <TableCell colSpan={2}>Op. gravada</TableCell>
            <TableCell className="text-right">{soles(documento.subtotal)}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell colSpan={2}>IGV (18 %)</TableCell>
            <TableCell className="text-right">{soles(documento.igv)}</TableCell>
          </TableRow>
          <TableRow>
            <TableHead colSpan={2} className="text-sm text-foreground">
              {etiquetaTotal}
            </TableHead>
            <TableHead className="text-right text-sm text-foreground">{soles(documento.total)}</TableHead>
          </TableRow>
        </>
      }
    >
      {documento.items.map((i, k) => (
        <TableRow key={k}>
          <TableCell className="whitespace-normal">{i.descripcion}</TableCell>
          <TableCell>{i.cantidad}</TableCell>
          <TableCell className="text-right">{soles(i.importe)}</TableCell>
        </TableRow>
      ))}
    </TablaDatos>
  );
}

export default function VincularComprobante() {
  const [ordenes, setOrdenes] = useState<OrdenPorVincular[]>([]);
  const [ordenId, setOrdenId] = useState('');
  const [detalle, setDetalle] = useState<Detalle | null>(null);
  const [comprobante, setComprobante] = useState<Comprobante | null>(null);
  const [error, setError] = useState<ErrorApi | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const cargarOrdenes = useCallback(async () => {
    try {
      setOrdenes((await api.get<OrdenPorVincular[]>('/ordenes/por-vincular')).data);
    } catch (err) {
      setError(leerErrorApi(err));
    }
  }, []);

  useEffect(() => {
    void cargarOrdenes();
  }, [cargarOrdenes]);

  const cargarDetalle = async (id: string) => {
    setDetalle(null);
    setComprobante(null);
    setError(null);
    if (!id) return;
    try {
      setDetalle((await api.get<Detalle>(`/ordenes/${id}/vinculacion`)).data);
    } catch (err) {
      setError(leerErrorApi(err));
    }
  };

  /** Pasos 1-2: SEL-04 -> TBL-05/06/07 y TBL-02. */
  const seleccionar = (id: string) => {
    setOrdenId(id);
    void cargarDetalle(id);
  };

  /** BTN-10 Vincular comprobante (pasos 3 a 6; flujo 4.a «Pendiente de Facturación»). */
  const buscar = async () => {
    setError(null);
    setOcupado(true);
    try {
      setComprobante((await api.get<Comprobante>(`/ordenes/${ordenId}/vinculacion/comprobante`)).data);
    } catch (err) {
      setComprobante(null);
      setError(leerErrorApi(err));
    } finally {
      setOcupado(false);
    }
  };

  /** BTN-11 Confirmar vinculación (pasos 8 a 13). */
  const confirmar = async () => {
    if (!comprobante) return;
    setError(null);
    setOcupado(true);
    try {
      const r = await api.post<{ mensaje: string }>(`/ordenes/${ordenId}/vinculacion`, { comprobanteId: comprobante.id });
      toast.success(r.data.mensaje);
      setComprobante(null);
      await Promise.all([cargarDetalle(ordenId), cargarOrdenes()]);
    } catch (err) {
      setError(leerErrorApi(err));
    } finally {
      setOcupado(false);
    }
  };

  /** BTN-02 Cancelar vinculación (flujo 5.a): limpia la vista previa, sin cambios. */
  const cancelar = () => {
    setComprobante(null);
    setError(null);
  };

  const vinculada = detalle?.orden.comprobanteId != null;
  const documento = vinculada ? detalle?.comprobante ?? null : comprobante;
  const totalServicios = detalle?.servicios.reduce((s, i) => s + i.subtotal, 0) ?? 0;
  const totalRepuestos = detalle?.repuestos.reduce((s, i) => s + i.subtotal, 0) ?? 0;

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina icono={Link2Icon} titulo="Vincular comprobante" descripcion="Vincular comprobante de pago a una orden de servicio finalizada." />

      <Card>
        <CardContent className="pt-6">
          <Campo id="vincular-orden" etiqueta="Orden de servicio Finalizada" className="max-w-xl">
            <NativeSelect value={ordenId} onChange={(e) => seleccionar(e.target.value)}>
              <option value="">{ordenes.length ? 'Seleccione…' : 'No hay órdenes finalizadas por vincular'}</option>
              {ordenes.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nroOrden} · {o.cliente} · {o.placa ?? 'sin placa'} ·{' '}
                  {o.comprobanteEmitido ? 'Comprobante emitido' : 'Pendiente de Facturación'}
                </option>
              ))}
            </NativeSelect>
          </Campo>
        </CardContent>
      </Card>

      {detalle && (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>Orden {detalle.orden.nroOrden}</CardTitle>
            <EtiquetaEstado tono={TONO_ORDEN[detalle.orden.estado] ?? 'gris'} punto>
              {ESTADO_ORDEN[detalle.orden.estado] ?? detalle.orden.estado}
            </EtiquetaEstado>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Cliente</dt>
                <dd className="text-sm">{detalle.cliente.nombre}</dd>
                <dd className="text-sm text-muted-foreground">
                  {detalle.cliente.tipoDocumento ? `${detalle.cliente.tipoDocumento} ${detalle.cliente.numeroDocumento}` : 'Sin documento'} · Celular{' '}
                  {detalle.cliente.telefono ?? '—'}
                </dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Vehículo</dt>
                <dd className="text-sm">Placa {detalle.vehiculo.placa ?? '—'}</dd>
                <dd className="text-sm text-muted-foreground">
                  {detalle.vehiculo.modelo ?? 'Modelo —'} · {detalle.vehiculo.color ?? 'Color —'}
                </dd>
              </div>
            </dl>

            <h3 className="text-sm font-medium">Servicios realizados</h3>
            <TablaDatos
              columnas={['Descripción', 'Cantidad', { contenido: 'Subtotal', className: 'text-right' }]}
              filas={detalle.servicios.length}
              vacio={{ titulo: 'Sin servicios en la proforma aprobada.' }}
              pie={
                <TableRow>
                  <TableHead colSpan={2} className="text-sm text-foreground">
                    Total servicios
                  </TableHead>
                  <TableHead className="text-right text-sm text-foreground">{soles(totalServicios)}</TableHead>
                </TableRow>
              }
            >
              {detalle.servicios.map((s, k) => (
                <TableRow key={k}>
                  <TableCell className="whitespace-normal">{s.descripcion}</TableCell>
                  <TableCell>{s.cantidad}</TableCell>
                  <TableCell className="text-right">{soles(s.subtotal)}</TableCell>
                </TableRow>
              ))}
            </TablaDatos>

            <h3 className="text-sm font-medium">Repuestos utilizados</h3>
            <TablaDatos
              columnas={['Código', 'Descripción', 'Cantidad', 'Costo unitario', { contenido: 'Subtotal', className: 'text-right' }]}
              filas={detalle.repuestos.length}
              vacio={{ titulo: 'La orden no tiene repuestos registrados.' }}
              pie={
                <TableRow>
                  <TableHead colSpan={4} className="text-sm text-foreground">
                    Total repuestos
                  </TableHead>
                  <TableHead className="text-right text-sm text-foreground">{soles(totalRepuestos)}</TableHead>
                </TableRow>
              }
            >
              {detalle.repuestos.map((r) => (
                <TableRow key={r.productoId}>
                  <TableCell>{r.codigo}</TableCell>
                  <TableCell className="whitespace-normal">{r.nombre}</TableCell>
                  <TableCell>{r.cantidad}</TableCell>
                  <TableCell>{soles(r.precioUnitario)}</TableCell>
                  <TableCell className="text-right">{soles(r.subtotal)}</TableCell>
                </TableRow>
              ))}
            </TablaDatos>

            {/* LBL-02: flujo 2.a (orden sin servicio o repuesto) */}
            {detalle.bloqueo && !vinculada && <Alerta tono="error">{detalle.bloqueo.mensaje}</Alerta>}

            {vinculada && documento && (
              <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-4">
                <h3 className="text-sm font-medium">Comprobante vinculado</h3>
                <p className="text-sm">
                  <strong>{TIPO[documento.tipo] ?? documento.tipo}</strong> {documento.numeroCompleto} · {new Date(documento.fechaEmision).toLocaleString('es-PE')}
                </p>
                <p className="text-sm text-muted-foreground">
                  {documento.cliente.nombre} · {documento.cliente.tipoDocumento} {documento.cliente.numeroDocumento}
                </p>
                <TablaComprobante documento={documento} etiquetaTotal="Total facturado" />
                {detalle.orden.fechaVinculacion && (
                  <p className="text-sm text-muted-foreground">
                    Vinculado el {new Date(detalle.orden.fechaVinculacion).toLocaleString('es-PE')} · La orden es de solo lectura.
                  </p>
                )}
              </div>
            )}

            {error && !comprobante && <Alerta tono="error">{error.mensaje}</Alerta>}

            {!vinculada && (
              <div className="flex flex-wrap justify-end gap-2">
                <Button onClick={() => void buscar()} disabled={ocupado || detalle.bloqueo !== null}>
                  {ocupado && <Spinner data-icon="inline-start" aria-hidden="true" />}
                  {ocupado && !comprobante ? 'Buscando…' : 'Vincular comprobante'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* LBL-05: vista previa y confirmación de la vinculación (flujo 5.a: Cancelar no cambia nada) */}
      {!vinculada && comprobante && (
        <DialogoConfirmacion
          titulo="Comprobante emitido"
          descripcion={`${TIPO[comprobante.tipo] ?? comprobante.tipo} ${comprobante.numeroCompleto} · ${new Date(comprobante.fechaEmision).toLocaleString('es-PE')}`}
          destructiva={false}
          etiquetaConfirmar="Confirmar vinculación"
          etiquetaProcesando="Vinculando…"
          procesando={ocupado}
          error={error?.mensaje}
          alConfirmar={() => void confirmar()}
          alCerrar={cancelar}
        >
          <p className="text-sm text-muted-foreground">
            {comprobante.cliente.nombre} · {comprobante.cliente.tipoDocumento} {comprobante.cliente.numeroDocumento}
          </p>
          <TablaComprobante documento={comprobante} etiquetaTotal="Total facturado" />
        </DialogoConfirmacion>
      )}
    </section>
  );
}
