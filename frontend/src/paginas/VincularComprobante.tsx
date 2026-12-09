import { useCallback, useEffect, useState } from 'react';
import { Link2Icon } from 'lucide-react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { ESTADO_ORDEN } from './EditarOrden';
import { Alerta } from '@/componentes/Alerta';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { EtiquetaEstado, type Tono } from '@/componentes/EtiquetaEstado';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Label } from '@/componentes/ui/label';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Spinner } from '@/componentes/ui/spinner';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';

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

const Subtitulo = ({ children }: { children: React.ReactNode }) => (
  <h4 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{children}</h4>
);

// Tabla con borde propia de la pantalla: todas sus cifras son de lectura.
const Caja = ({ children }: { children: React.ReactNode }) => <div className="overflow-hidden rounded-lg border">{children}</div>;

export default function VincularComprobante() {
  const [ordenes, setOrdenes] = useState<OrdenPorVincular[]>([]);
  const [ordenId, setOrdenId] = useState('');
  const [detalle, setDetalle] = useState<Detalle | null>(null);
  const [comprobante, setComprobante] = useState<Comprobante | null>(null);
  const [error, setError] = useState<ErrorApi | null>(null);
  const [exito, setExito] = useState<string | null>(null);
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
    setExito(null);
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
      setExito(r.data.mensaje);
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
        <CardContent className="flex flex-col gap-4 pt-6">
          <div className="flex max-w-xl flex-col gap-1.5">
            <Label htmlFor="vincular-orden">
              Orden de servicio Finalizada <span className="font-normal text-muted-foreground">(SEL-04)</span>
            </Label>
            <NativeSelect id="vincular-orden" value={ordenId} onChange={(e) => seleccionar(e.target.value)}>
              <option value="">{ordenes.length ? 'Seleccione…' : 'No hay órdenes finalizadas por vincular'}</option>
              {ordenes.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nroOrden} · {o.cliente} · {o.placa ?? 'sin placa'} ·{' '}
                  {o.comprobanteEmitido ? 'Comprobante emitido' : 'Pendiente de Facturación'}
                </option>
              ))}
            </NativeSelect>
          </div>
          {/* Si la orden vinculada salió de la lista, sigue visible en modo consulta */}
          {exito && <Alerta tono="exito">{exito}</Alerta>}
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
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <Subtitulo>Cliente (TBL-05)</Subtitulo>
                <p className="text-sm">{detalle.cliente.nombre}</p>
                <p className="text-sm text-muted-foreground">
                  {detalle.cliente.tipoDocumento
                    ? `${detalle.cliente.tipoDocumento} ${detalle.cliente.numeroDocumento}`
                    : 'Sin documento'}{' '}
                  · Celular {detalle.cliente.telefono ?? '—'}
                </p>
              </div>
              <div className="flex flex-col gap-1">
                <Subtitulo>Vehículo (TBL-06)</Subtitulo>
                <p className="text-sm">Placa {detalle.vehiculo.placa ?? '—'}</p>
                <p className="text-sm text-muted-foreground">
                  {detalle.vehiculo.modelo ?? 'Modelo —'} · {detalle.vehiculo.color ?? 'Color —'}
                </p>
              </div>
            </div>

            <Subtitulo>Servicios realizados (TBL-07)</Subtitulo>
            <Caja>
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow>
                    <TableHead>Descripción</TableHead>
                    <TableHead>Cantidad</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detalle.servicios.length === 0 ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={3} className="text-muted-foreground">
                        Sin servicios en la proforma aprobada.
                      </TableCell>
                    </TableRow>
                  ) : (
                    detalle.servicios.map((s, k) => (
                      <TableRow key={k}>
                        <TableCell className="whitespace-normal">{s.descripcion}</TableCell>
                        <TableCell>{s.cantidad}</TableCell>
                        <TableCell className="text-right">{soles(s.subtotal)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
                {detalle.servicios.length > 0 && (
                  <TableFooter>
                    <TableRow>
                      <TableHead colSpan={2} className="text-sm text-foreground">
                        Total servicios
                      </TableHead>
                      <TableHead className="text-right text-sm text-foreground">{soles(totalServicios)}</TableHead>
                    </TableRow>
                  </TableFooter>
                )}
              </Table>
            </Caja>

            <Subtitulo>Repuestos utilizados (TBL-02)</Subtitulo>
            <Caja>
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow>
                    <TableHead>Código</TableHead>
                    <TableHead>Descripción</TableHead>
                    <TableHead>Cantidad</TableHead>
                    <TableHead>Costo unitario</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detalle.repuestos.length === 0 ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={5} className="text-muted-foreground">
                        La orden no tiene repuestos registrados.
                      </TableCell>
                    </TableRow>
                  ) : (
                    detalle.repuestos.map((r) => (
                      <TableRow key={r.productoId}>
                        <TableCell>{r.codigo}</TableCell>
                        <TableCell className="whitespace-normal">{r.nombre}</TableCell>
                        <TableCell>{r.cantidad}</TableCell>
                        <TableCell>{soles(r.precioUnitario)}</TableCell>
                        <TableCell className="text-right">{soles(r.subtotal)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
                {detalle.repuestos.length > 0 && (
                  <TableFooter>
                    <TableRow>
                      <TableHead colSpan={4} className="text-sm text-foreground">
                        Total repuestos
                      </TableHead>
                      <TableHead className="text-right text-sm text-foreground">{soles(totalRepuestos)}</TableHead>
                    </TableRow>
                  </TableFooter>
                )}
              </Table>
            </Caja>

            {/* LBL-02: flujo 2.a (orden sin servicio o repuesto) */}
            {detalle.bloqueo && !vinculada && <Alerta tono="error">{detalle.bloqueo.mensaje}</Alerta>}

            {documento && (
              // LBL-05
              <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-4">
                <Subtitulo>
                  {vinculada ? 'Comprobante vinculado' : 'Comprobante emitido'} (LBL-05)
                </Subtitulo>
                <p className="text-sm">
                  <strong>{TIPO[documento.tipo] ?? documento.tipo}</strong> {documento.numeroCompleto} ·{' '}
                  {new Date(documento.fechaEmision).toLocaleString('es-PE')}
                </p>
                <p className="text-sm text-muted-foreground">
                  {documento.cliente.nombre} · {documento.cliente.tipoDocumento} {documento.cliente.numeroDocumento}
                </p>
                <Caja>
                  <Table>
                    <TableHeader className="bg-muted/40">
                      <TableRow>
                        <TableHead>Descripción</TableHead>
                        <TableHead>Cantidad</TableHead>
                        <TableHead className="text-right">Importe</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {documento.items.map((i, k) => (
                        <TableRow key={k}>
                          <TableCell className="whitespace-normal">{i.descripcion}</TableCell>
                          <TableCell>{i.cantidad}</TableCell>
                          <TableCell className="text-right">{soles(i.importe)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                    <TableFooter>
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
                          Total facturado
                        </TableHead>
                        <TableHead className="text-right text-sm text-foreground">{soles(documento.total)}</TableHead>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </Caja>
                {vinculada && detalle.orden.fechaVinculacion && (
                  <p className="text-sm text-muted-foreground">
                    Vinculado el {new Date(detalle.orden.fechaVinculacion).toLocaleString('es-PE')} · La orden es de
                    solo lectura.
                  </p>
                )}
              </div>
            )}

            {error && (
              <Alerta tono="error">
                {error.codigo && <strong>{error.codigo}: </strong>}
                {error.mensaje}
              </Alerta>
            )}

            {!vinculada && (
              <div className="flex flex-wrap justify-end gap-2">
                {comprobante ? (
                  <>
                    <Button variant="secondary" onClick={cancelar} disabled={ocupado}>
                      Cancelar vinculación
                    </Button>
                    <Button onClick={() => void confirmar()} disabled={ocupado}>
                      {ocupado && <Spinner />}
                      {ocupado ? 'Vinculando…' : 'Confirmar vinculación'}
                    </Button>
                  </>
                ) : (
                  <Button onClick={() => void buscar()} disabled={ocupado || detalle.bloqueo !== null}>
                    {ocupado && <Spinner />}
                    {ocupado ? 'Buscando…' : 'Vincular comprobante'}
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </section>
  );
}
