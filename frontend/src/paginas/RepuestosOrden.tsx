import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { ESTADO_ORDEN } from './EditarOrden';

/**
 * INT-005 — Imputar repuestos a la orden (ILA-0005, EDU-0002, CU-TAL-05 + CU-TAL-09).
 * LBL-03 estado · SEL-05 repuesto · INP-09 cantidad · BTN-11 Agregar repuesto
 * · TBL-02 grilla temporal · BTN-13 Guardar repuestos · BTN-14 Cancelar
 * · LBL-01 confirmación · LBL-04 avisos (orden cerrada, stock insuficiente).
 *
 * La grilla TBL-02 es temporal: el stock se descuenta en el servidor, en una sola
 * transacción, al presionar BTN-13. Si se cancela, el inventario no cambia.
 */

interface OpcionRepuesto {
  id: number;
  codigo: string;
  nombre: string;
  categoria: string;
  codigoBarras: string | null;
  stockActual: number;
  precioVenta: number;
}

interface RepuestoAsignado {
  productoId: number;
  codigo: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  fechaRegistro: string;
  usuario: string;
}

interface DatosOrden {
  orden: { id: number; nroOrden: string; estado: string; cliente: string; placa: string | null };
  admiteRepuestos: boolean;
  items: RepuestoAsignado[];
  total: number;
}

interface ResultadoImputacion {
  mensaje: string;
  total: number;
  alertas: Array<{ codigo: string; mensaje: string }>;
}

interface FilaGrilla {
  producto: OpcionRepuesto;
  cantidad: string;
}

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const enteroPositivo = (v: string) => /^\d+$/.test(v.trim()) && Number(v) > 0;

export default function RepuestosOrden({ ordenId, alCerrar }: { ordenId: number; alCerrar: (mensaje?: string) => void }) {
  const [datos, setDatos] = useState<DatosOrden | null>(null);
  const [catalogo, setCatalogo] = useState<OpcionRepuesto[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [productoId, setProductoId] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [grilla, setGrilla] = useState<FilaGrilla[]>([]);
  const [error, setError] = useState<ErrorApi | null>(null);
  const [exito, setExito] = useState<ResultadoImputacion | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const [d, c] = await Promise.all([
        api.get<DatosOrden>(`/ordenes/${ordenId}/repuestos`),
        api.get<OpcionRepuesto[]>('/ordenes/catalogo-repuestos'),
      ]);
      setDatos(d.data);
      setCatalogo(c.data);
    } catch (err) {
      setError(leerErrorApi(err));
    }
  }, [ordenId]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  // Búsqueda por nombre, código o código de barras (lector óptico).
  const opciones = useMemo(() => {
    const t = busqueda.trim().toLowerCase();
    if (!t) return catalogo;
    return catalogo.filter(
      (p) => p.nombre.toLowerCase().includes(t) || p.codigo.toLowerCase().startsWith(t) || p.codigoBarras === busqueda.trim(),
    );
  }, [catalogo, busqueda]);

  // Al escanear un código de barras exacto, se selecciona el repuesto.
  useEffect(() => {
    if (opciones.length === 1 && opciones[0].codigoBarras === busqueda.trim()) setProductoId(String(opciones[0].id));
  }, [opciones, busqueda]);

  const total = grilla.reduce((s, f) => s + (enteroPositivo(f.cantidad) ? Number(f.cantidad) * f.producto.precioVenta : 0), 0);

  /** BTN-11 Agregar repuesto (pasos 3 a 7). */
  const agregar = (e: FormEvent) => {
    e.preventDefault();
    setExito(null);
    const producto = catalogo.find((p) => String(p.id) === productoId);
    if (!producto) return setError({ mensaje: 'Seleccione el repuesto.', campo: 'productoId' });
    if (!enteroPositivo(cantidad)) {
      return setError({ codigo: 'MSG-163', mensaje: 'La cantidad debe ser un número entero mayor que cero.', campo: 'cantidad' });
    }
    // Flujo 5.a: repuesto ya presente en la grilla temporal
    if (grilla.some((f) => f.producto.id === producto.id)) {
      return setError({
        codigo: 'REPUESTO-DUPLICADO',
        mensaje: `${producto.nombre} ya está en la grilla. Modifique la cantidad en su fila.`,
        campo: `producto-${producto.id}`,
      });
    }
    // Flujo 6.a (verificación previa; el servidor la repite con bloqueo al guardar)
    if (Number(cantidad) > producto.stockActual) {
      return setError({
        codigo: 'STOCK-INSUFICIENTE',
        mensaje: `Stock insuficiente de ${producto.nombre}: hay ${producto.stockActual} disponibles.`,
        campo: 'cantidad',
      });
    }
    setGrilla([...grilla, { producto, cantidad: String(Number(cantidad)) }]);
    setError(null);
    setProductoId('');
    setCantidad('1');
    setBusqueda('');
  };

  const cambiarCantidad = (id: number, valor: string) =>
    setGrilla(grilla.map((f) => (f.producto.id === id ? { ...f, cantidad: valor } : f)));

  const quitar = (id: number) => setGrilla(grilla.filter((f) => f.producto.id !== id));

  /** BTN-13 Guardar repuestos (pasos 8 a 10). */
  const guardar = async () => {
    setError(null);
    setExito(null);
    const invalida = grilla.find((f) => !enteroPositivo(f.cantidad));
    if (invalida) {
      return setError({
        codigo: 'MSG-163',
        mensaje: `La cantidad de ${invalida.producto.nombre} debe ser un número entero mayor que cero.`,
        campo: `producto-${invalida.producto.id}`,
      });
    }
    setGuardando(true);
    try {
      const r = await api.post<ResultadoImputacion>(`/ordenes/${ordenId}/repuestos`, {
        items: grilla.map((f) => ({ productoId: f.producto.id, cantidad: Number(f.cantidad) })),
      });
      setExito(r.data);
      setGrilla([]);
      await cargar();
    } catch (err) {
      setError(leerErrorApi(err));
      void cargar(); // refresca el stock disponible mostrado
    } finally {
      setGuardando(false);
    }
  };

  /** BTN-14 Cancelar (flujo 8.a): descarta la grilla sin tocar el inventario. */
  const cancelar = () => {
    setGrilla([]);
    alCerrar(exito ? `${exito.mensaje} · Total: ${soles(exito.total)}` : undefined);
  };

  if (!datos) {
    return (
      <div className="tarjeta">
        {error ? <p className="mensaje error">{error.mensaje}</p> : <p className="sutil">Cargando la orden…</p>}
        <button className="secundario" onClick={() => alCerrar()}>
          Volver
        </button>
      </div>
    );
  }

  const { orden } = datos;
  const filaConError = error?.campo?.startsWith('producto-') ? Number(error.campo.slice(9)) : null;
  const seleccionado = catalogo.find((p) => String(p.id) === productoId);

  return (
    <div className="tarjeta">
      <div className="encabezado">
        <h3>Repuestos de la orden {orden.nroOrden}</h3>
        {/* LBL-03 */}
        <span className={`estado ${orden.estado}`}>{ESTADO_ORDEN[orden.estado] ?? orden.estado}</span>
      </div>
      <p className="sutil">
        {orden.cliente} · Placa {orden.placa ?? '—'}
      </p>

      {exito && (
        <>
          <p className="mensaje exito">
            {exito.mensaje} · Total imputado: <strong>{soles(exito.total)}</strong>
          </p>
          {exito.alertas.map((a) => (
            <p key={a.mensaje} className="mensaje alerta">
              <strong>{a.codigo}: </strong>
              {a.mensaje}
            </p>
          ))}
        </>
      )}

      {!datos.admiteRepuestos ? (
        // Flujo 2.a — LBL-04
        <p className="mensaje error">
          No se pueden cargar repuestos a esta orden: solo las órdenes Recepcionado o En Proceso admiten repuestos.
        </p>
      ) : (
        <>
          <h4 className="subtitulo">Agregar repuesto</h4>
          <form className="rejilla" onSubmit={agregar} noValidate>
            <label>
              Buscar <span className="sutil">(nombre, código o código de barras)</span>
              <input value={busqueda} placeholder="Escanee o digite" onChange={(e) => setBusqueda(e.target.value)} />
            </label>
            <label className={error?.campo === 'productoId' ? 'invalido' : ''}>
              Repuesto <span className="sutil">(SEL-05)</span>
              <select value={productoId} onChange={(e) => setProductoId(e.target.value)}>
                <option value="">Seleccione… ({opciones.length})</option>
                {opciones.map((p) => (
                  <option key={p.id} value={p.id} disabled={p.stockActual === 0}>
                    {p.nombre} · {p.codigo} · stock {p.stockActual} · {soles(p.precioVenta)}
                  </option>
                ))}
              </select>
            </label>
            <label className={error?.campo === 'cantidad' ? 'invalido' : ''}>
              Cantidad <span className="sutil">(INP-09)</span>
              <input inputMode="numeric" value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
            </label>
            <div className="acciones">
              <button type="submit" className="secundario">
                Agregar repuesto
              </button>
            </div>
          </form>
          {seleccionado && (
            <p className="sutil">
              Disponible: <strong>{seleccionado.stockActual}</strong> u. · Precio de venta: {soles(seleccionado.precioVenta)}
            </p>
          )}

          {/* TBL-02 — grilla temporal */}
          <div className="tabla-scroll">
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Descripción</th>
                  <th>Cantidad</th>
                  <th>Costo unitario</th>
                  <th>Subtotal</th>
                  <th>Disponible</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {grilla.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="sutil">
                      Agregue los repuestos que usará en la orden.
                    </td>
                  </tr>
                ) : (
                  grilla.map((f) => (
                    <tr key={f.producto.id} className={filaConError === f.producto.id ? 'fila-error' : ''}>
                      <td>{f.producto.codigo}</td>
                      <td className="ajustar">{f.producto.nombre}</td>
                      <td>
                        <input
                          className="cantidad-fila"
                          inputMode="numeric"
                          aria-label={`Cantidad de ${f.producto.nombre}`}
                          value={f.cantidad}
                          onChange={(e) => cambiarCantidad(f.producto.id, e.target.value)}
                        />
                      </td>
                      <td>{soles(f.producto.precioVenta)}</td>
                      <td>{enteroPositivo(f.cantidad) ? soles(Number(f.cantidad) * f.producto.precioVenta) : '—'}</td>
                      <td>{f.producto.stockActual}</td>
                      <td>
                        <button type="button" className="secundario" onClick={() => quitar(f.producto.id)}>
                          Quitar
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {grilla.length > 0 && (
                <tfoot>
                  <tr>
                    <th colSpan={4}>Total a imputar</th>
                    <th colSpan={3}>{soles(total)}</th>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </>
      )}

      {error && (
        <p className="mensaje error">
          {error.codigo && <strong>{error.codigo}: </strong>}
          {error.mensaje}
        </p>
      )}

      <div className="acciones">
        <button type="button" className="secundario" onClick={cancelar} disabled={guardando}>
          {grilla.length > 0 ? 'Cancelar' : 'Volver'}
        </button>
        {datos.admiteRepuestos && (
          <button type="button" onClick={() => void guardar()} disabled={guardando || grilla.length === 0}>
            {guardando ? 'Guardando…' : 'Guardar repuestos'}
          </button>
        )}
      </div>

      <h4 className="subtitulo">Repuestos asignados a la orden</h4>
      <div className="tabla-scroll">
        <table>
          <thead>
            <tr>
              <th>Código</th>
              <th>Descripción</th>
              <th>Cantidad</th>
              <th>Costo unitario</th>
              <th>Subtotal</th>
              <th>Registrado</th>
            </tr>
          </thead>
          <tbody>
            {datos.items.length === 0 ? (
              <tr>
                <td colSpan={6} className="sutil">
                  La orden aún no tiene repuestos asignados.
                </td>
              </tr>
            ) : (
              datos.items.map((i) => (
                <tr key={i.productoId}>
                  <td>{i.codigo}</td>
                  <td className="ajustar">{i.nombre}</td>
                  <td>{i.cantidad}</td>
                  <td>{soles(i.precioUnitario)}</td>
                  <td>{soles(i.subtotal)}</td>
                  <td className="sutil">
                    {new Date(i.fechaRegistro).toLocaleString('es-PE')} · {i.usuario}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {datos.items.length > 0 && (
            <tfoot>
              <tr>
                <th colSpan={4}>Total de repuestos</th>
                <th colSpan={2}>{soles(datos.total)}</th>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
