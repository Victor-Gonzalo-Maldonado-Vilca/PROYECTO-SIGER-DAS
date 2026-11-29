import { useCallback, useEffect, useState } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { ESTADO_ORDEN } from './EditarOrden';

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
    <section>
      <div className="encabezado">
        <h2>Vincular comprobante de pago</h2>
      </div>

      <div className="tarjeta">
        <label>
          Orden de servicio Finalizada <span className="sutil">(SEL-04)</span>
          <select value={ordenId} onChange={(e) => seleccionar(e.target.value)}>
            <option value="">{ordenes.length ? 'Seleccione…' : 'No hay órdenes finalizadas por vincular'}</option>
            {ordenes.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nroOrden} · {o.cliente} · {o.placa ?? 'sin placa'} ·{' '}
                {o.comprobanteEmitido ? 'Comprobante emitido' : 'Pendiente de Facturación'}
              </option>
            ))}
          </select>
        </label>
        {/* Si la orden vinculada salió de la lista, sigue visible en modo consulta */}
        {exito && <p className="mensaje exito">{exito}</p>}
      </div>

      {detalle && (
        <div className="tarjeta">
          <div className="encabezado">
            <h3>Orden {detalle.orden.nroOrden}</h3>
            <span className={`estado ${detalle.orden.estado}`}>{ESTADO_ORDEN[detalle.orden.estado] ?? detalle.orden.estado}</span>
          </div>

          <div className="rejilla">
            <div>
              <h4 className="subtitulo">Cliente (TBL-05)</h4>
              <p>
                {detalle.cliente.nombre}
                <br />
                <span className="sutil">
                  {detalle.cliente.tipoDocumento
                    ? `${detalle.cliente.tipoDocumento} ${detalle.cliente.numeroDocumento}`
                    : 'Sin documento'}{' '}
                  · Celular {detalle.cliente.telefono ?? '—'}
                </span>
              </p>
            </div>
            <div>
              <h4 className="subtitulo">Vehículo (TBL-06)</h4>
              <p>
                Placa {detalle.vehiculo.placa ?? '—'}
                <br />
                <span className="sutil">
                  {detalle.vehiculo.modelo ?? 'Modelo —'} · {detalle.vehiculo.color ?? 'Color —'}
                </span>
              </p>
            </div>
          </div>

          <h4 className="subtitulo">Servicios realizados (TBL-07)</h4>
          <div className="tabla-scroll">
            <table>
              <thead>
                <tr>
                  <th>Descripción</th>
                  <th>Cantidad</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {detalle.servicios.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="sutil">
                      Sin servicios en la proforma aprobada.
                    </td>
                  </tr>
                ) : (
                  detalle.servicios.map((s, k) => (
                    <tr key={k}>
                      <td className="ajustar">{s.descripcion}</td>
                      <td>{s.cantidad}</td>
                      <td>{soles(s.subtotal)}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {detalle.servicios.length > 0 && (
                <tfoot>
                  <tr>
                    <th colSpan={2}>Total servicios</th>
                    <th>{soles(totalServicios)}</th>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          <h4 className="subtitulo">Repuestos utilizados (TBL-02)</h4>
          <div className="tabla-scroll">
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Descripción</th>
                  <th>Cantidad</th>
                  <th>Costo unitario</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {detalle.repuestos.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="sutil">
                      La orden no tiene repuestos registrados.
                    </td>
                  </tr>
                ) : (
                  detalle.repuestos.map((r) => (
                    <tr key={r.productoId}>
                      <td>{r.codigo}</td>
                      <td className="ajustar">{r.nombre}</td>
                      <td>{r.cantidad}</td>
                      <td>{soles(r.precioUnitario)}</td>
                      <td>{soles(r.subtotal)}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {detalle.repuestos.length > 0 && (
                <tfoot>
                  <tr>
                    <th colSpan={4}>Total repuestos</th>
                    <th>{soles(totalRepuestos)}</th>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          {/* LBL-02: flujo 2.a (orden sin servicio o repuesto) */}
          {detalle.bloqueo && !vinculada && <p className="mensaje error">{detalle.bloqueo.mensaje}</p>}

          {documento && (
            // LBL-05
            <div className="resumen">
              <h4 className="subtitulo ancho-completo">
                {vinculada ? 'Comprobante vinculado' : 'Comprobante emitido'} (LBL-05)
              </h4>
              <p className="ancho-completo">
                <strong>{TIPO[documento.tipo] ?? documento.tipo}</strong> {documento.numeroCompleto} ·{' '}
                {new Date(documento.fechaEmision).toLocaleString('es-PE')}
                <br />
                <span className="sutil">
                  {documento.cliente.nombre} · {documento.cliente.tipoDocumento} {documento.cliente.numeroDocumento}
                </span>
              </p>
              <table className="ancho-completo">
                <thead>
                  <tr>
                    <th>Descripción</th>
                    <th>Cantidad</th>
                    <th>Importe</th>
                  </tr>
                </thead>
                <tbody>
                  {documento.items.map((i, k) => (
                    <tr key={k}>
                      <td className="ajustar">{i.descripcion}</td>
                      <td>{i.cantidad}</td>
                      <td>{soles(i.importe)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={2}>Op. gravada</td>
                    <td>{soles(documento.subtotal)}</td>
                  </tr>
                  <tr>
                    <td colSpan={2}>IGV (18 %)</td>
                    <td>{soles(documento.igv)}</td>
                  </tr>
                  <tr>
                    <th colSpan={2}>Total facturado</th>
                    <th>{soles(documento.total)}</th>
                  </tr>
                </tfoot>
              </table>
              {vinculada && detalle.orden.fechaVinculacion && (
                <p className="sutil ancho-completo">
                  Vinculado el {new Date(detalle.orden.fechaVinculacion).toLocaleString('es-PE')} · La orden es de
                  solo lectura.
                </p>
              )}
            </div>
          )}

          {error && (
            <p className="mensaje error">
              {error.codigo && <strong>{error.codigo}: </strong>}
              {error.mensaje}
            </p>
          )}

          {!vinculada && (
            <div className="acciones">
              {comprobante ? (
                <>
                  <button type="button" className="secundario" onClick={cancelar} disabled={ocupado}>
                    Cancelar vinculación
                  </button>
                  <button type="button" onClick={() => void confirmar()} disabled={ocupado}>
                    {ocupado ? 'Vinculando…' : 'Confirmar vinculación'}
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => void buscar()} disabled={ocupado || detalle.bloqueo !== null}>
                  {ocupado ? 'Buscando…' : 'Vincular comprobante'}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
