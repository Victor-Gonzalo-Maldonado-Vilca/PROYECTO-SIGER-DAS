import { useCallback, useEffect, useState } from 'react';
import { Campo } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { Codigo } from '@/componentes/celdas';
import { Acciones } from '@/componentes/Panel';
import { DetailList } from '@/componentes/SidePanel';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Button } from '@/componentes/ui/button';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { MensajeError, TituloBloque } from '../componentes/TallerComunes';
import { ESTADO_ORDEN } from './EditarOrden';
import { importe } from '@/lib/formato';

/**
 * INT-007 — Vincular repuestos y servicios con el comprobante de pago
 * (ILA-0007, EDU-0002, CU-TAL-08). Solo el Administrador (ACT-0001).
 * SEL-04 orden Finalizado, TBL-05 cliente, TBL-06 vehículo, TBL-07 servicios, TBL-02 repuestos,
 * BTN-10 Vincular comprobante, LBL-05 comprobante, BTN-11 Confirmar vinculación,
 * BTN-02 Cancelar vinculación y LBL-01 / LBL-02. Pantalla de un solo flujo: sin panel lateral.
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

const soles = (n: number) => `S/ ${importe(n)}`;
const TIPO: Record<string, string> = { BOLETA: 'Boleta de venta electrónica', FACTURA: 'Factura electrónica' };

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
    <section className="flex flex-col gap-section">
      <PageHeader titulo="Vincular comprobante de pago" />

      <div className="flex flex-col gap-3">
        <Campo className="max-w-xl" etiqueta="Orden de servicio finalizada">
          <NativeSelect value={ordenId} onChange={(e) => seleccionar(e.target.value)}>
            <option value="">{ordenes.length ? 'Seleccione…' : 'No hay órdenes finalizadas por vincular'}</option>
            {ordenes.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nroOrden} - {o.cliente} - {o.placa ?? 'sin placa'} -{' '}
                {o.comprobanteEmitido ? 'Comprobante emitido' : 'Pendiente de Facturación'}
              </option>
            ))}
          </NativeSelect>
        </Campo>
        {/* Si la orden vinculada salió de la lista, sigue visible en modo consulta */}
        {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      </div>

      {detalle && (
        <div className="flex flex-col gap-section border-t pt-section">
          <div className="flex flex-wrap items-center gap-3">
            <h2 data-slot="seccion-titulo" className="text-lg font-semibold">
              Orden {detalle.orden.nroOrden}
            </h2>
            <StatusBadge estado={detalle.orden.estado}>{ESTADO_ORDEN[detalle.orden.estado] ?? detalle.orden.estado}</StatusBadge>
          </div>

          <div className="grid gap-section sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <TituloBloque>Cliente</TituloBloque>
              <DetailList
                datos={[
                  { etiqueta: 'Nombre', valor: detalle.cliente.nombre },
                  {
                    etiqueta: 'Documento',
                    valor: detalle.cliente.tipoDocumento ? `${detalle.cliente.tipoDocumento} ${detalle.cliente.numeroDocumento}` : 'Sin documento',
                  },
                  { etiqueta: 'Celular', valor: detalle.cliente.telefono },
                ]}
              />
            </div>
            <div className="flex flex-col gap-1">
              <TituloBloque>Vehículo</TituloBloque>
              <DetailList
                datos={[
                  { etiqueta: 'Placa', valor: detalle.vehiculo.placa ? <Codigo>{detalle.vehiculo.placa}</Codigo> : null },
                  { etiqueta: 'Modelo', valor: detalle.vehiculo.modelo },
                  { etiqueta: 'Color', valor: detalle.vehiculo.color },
                ]}
              />
            </div>
          </div>

          <TituloBloque>Servicios realizados</TituloBloque>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descripción</TableHead>
                <TableHead className="text-right">Cantidad</TableHead>
                <TableHead className="text-right">Subtotal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {detalle.servicios.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="whitespace-normal text-muted-foreground">
                    Sin servicios en la proforma aprobada.
                  </TableCell>
                </TableRow>
              ) : (
                detalle.servicios.map((s, k) => (
                  <TableRow key={k}>
                    <TableCell className="whitespace-normal">{s.descripcion}</TableCell>
                    <TableCell className="text-right tabular-nums">{s.cantidad}</TableCell>
                    <TableCell className="text-right tabular-nums">{soles(s.subtotal)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
            {detalle.servicios.length > 0 && (
              <TableFooter>
                <TableRow className="font-semibold">
                  <TableCell colSpan={2}>Total servicios</TableCell>
                  <TableCell className="text-right tabular-nums">{soles(totalServicios)}</TableCell>
                </TableRow>
              </TableFooter>
            )}
          </Table>

          <TituloBloque>Repuestos utilizados</TituloBloque>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead className="text-right">Cantidad</TableHead>
                <TableHead className="text-right">Costo unitario</TableHead>
                <TableHead className="text-right">Subtotal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {detalle.repuestos.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="whitespace-normal text-muted-foreground">
                    La orden no tiene repuestos registrados.
                  </TableCell>
                </TableRow>
              ) : (
                detalle.repuestos.map((r) => (
                  <TableRow key={r.productoId}>
                    <TableCell>
                      <Codigo>{r.codigo}</Codigo>
                    </TableCell>
                    <TableCell className="whitespace-normal">{r.nombre}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.cantidad}</TableCell>
                    <TableCell className="text-right tabular-nums">{soles(r.precioUnitario)}</TableCell>
                    <TableCell className="text-right tabular-nums">{soles(r.subtotal)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
            {detalle.repuestos.length > 0 && (
              <TableFooter>
                <TableRow className="font-semibold">
                  <TableCell colSpan={4}>Total repuestos</TableCell>
                  <TableCell className="text-right tabular-nums">{soles(totalRepuestos)}</TableCell>
                </TableRow>
              </TableFooter>
            )}
          </Table>

          {/* LBL-02: flujo 2.a (orden sin servicio o repuesto) */}
          {detalle.bloqueo && !vinculada && <Mensaje tono="error">{detalle.bloqueo.mensaje}</Mensaje>}

          {documento && (
            // LBL-05
            <div className="flex flex-col gap-2 border-t pt-4 text-sm">
              <TituloBloque>{vinculada ? 'Comprobante vinculado' : 'Comprobante emitido'}</TituloBloque>
              <DetailList
                datos={[
                  { etiqueta: 'Documento', valor: `${TIPO[documento.tipo] ?? documento.tipo} ${documento.numeroCompleto}` },
                  { etiqueta: 'Emisión', valor: new Date(documento.fechaEmision).toLocaleString('es-PE') },
                  { etiqueta: 'Cliente', valor: `${documento.cliente.nombre}, ${documento.cliente.tipoDocumento} ${documento.cliente.numeroDocumento}` },
                ]}
              />
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Descripción</TableHead>
                    <TableHead className="text-right">Cantidad</TableHead>
                    <TableHead className="text-right">Importe</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {documento.items.map((i, k) => (
                    <TableRow key={k}>
                      <TableCell className="whitespace-normal">{i.descripcion}</TableCell>
                      <TableCell className="text-right tabular-nums">{i.cantidad}</TableCell>
                      <TableCell className="text-right tabular-nums">{soles(i.importe)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={2}>Op. gravada</TableCell>
                    <TableCell className="text-right tabular-nums">{soles(documento.subtotal)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell colSpan={2}>IGV (18 %)</TableCell>
                    <TableCell className="text-right tabular-nums">{soles(documento.igv)}</TableCell>
                  </TableRow>
                  <TableRow className="font-semibold">
                    <TableCell colSpan={2}>Total facturado</TableCell>
                    <TableCell className="text-right tabular-nums">{soles(documento.total)}</TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
              {vinculada && detalle.orden.fechaVinculacion && (
                <p data-slot="texto" className="text-muted-foreground">
                  Vinculado el {new Date(detalle.orden.fechaVinculacion).toLocaleString('es-PE')}. La orden es de solo lectura.
                </p>
              )}
            </div>
          )}

          {error && <MensajeError error={error} />}

          {!vinculada && (
            <Acciones>
              {comprobante ? (
                <>
                  <Button type="button" variant="outline" onClick={cancelar} disabled={ocupado}>
                    Cancelar vinculación
                  </Button>
                  <Button type="button" onClick={() => void confirmar()} disabled={ocupado}>
                    {ocupado ? 'Vinculando…' : 'Confirmar vinculación'}
                  </Button>
                </>
              ) : (
                <Button type="button" onClick={() => void buscar()} disabled={ocupado || detalle.bloqueo !== null}>
                  {ocupado ? 'Buscando…' : 'Vincular comprobante'}
                </Button>
              )}
            </Acciones>
          )}
        </div>
      )}
    </section>
  );
}
