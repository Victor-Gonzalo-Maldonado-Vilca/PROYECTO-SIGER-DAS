import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import type { Usuario } from '../tipos';

/**
 * MOD-04 Gestión de Proformas (EDU-0021).
 *  - INT-084 / ILA-0084: TBL-14 con INP-25 (N.° de proforma u orden), SEL-09 (estado) y BTN-13 Buscar;
 *    BTN-05 Ver detalle (solo lectura, RN-VEN-03).
 *  - INT-083 / ILA-0083: SEL-04 orden (o cliente), SEL-05 repuesto, SEL-08 servicio, INP-09 cantidad,
 *    INP-24 costo unitario ajustado, BTN-07 Agregar, TBL-13 detalle, LBL-10 total, BTN-01 / BTN-02.
 *  - INT-085 / ILA-0085: BTN-03 Editar (partidas y SEL-09 estado).
 *  - INT-086 / ILA-0086: BTN-04 Eliminar con confirmación LBL-04 (solo Gerente).
 */

type Estado = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';
const ESTADO: Record<Estado, string> = { PENDIENTE: 'Pendiente', APROBADA: 'Aprobada', RECHAZADA: 'Rechazada' };

interface FilaProforma {
  id: number;
  nroProforma: string;
  ordenId: number | null;
  nroOrden: string | null;
  cliente: string;
  fecha: string;
  total: number;
  estado: Estado;
  facturada: boolean;
  editable: boolean;
  eliminable: boolean;
}

interface Partida {
  tipo: 'REPUESTO' | 'SERVICIO';
  productoId: number | null;
  codigo: string | null;
  descripcion: string;
  cantidad: number;
  costoUnitario: number;
  subtotal: number;
}

interface Detalle extends FilaProforma {
  version: number;
  clienteId: number;
  documentoCliente: string | null;
  placa: string | null;
  partidas: Partida[];
  subtotal: number;
  igv: number;
}

interface OrdenPresupuestable {
  id: number;
  nroOrden: string;
  estado: string;
  cliente: string;
  placa: string | null;
}
interface ClienteOpcion {
  id: number;
  nombre: string;
  documento: string | null;
}
interface Repuesto {
  id: number;
  codigo: string;
  nombre: string;
  stockActual: number;
  precioVenta: number;
}

/** Fila editable de TBL-13 (cantidades y costos como texto del formulario). */
interface FilaTBL13 {
  tipo: 'REPUESTO' | 'SERVICIO';
  productoId: number | null;
  codigo: string | null;
  descripcion: string;
  cantidad: string;
  costo: string;
}

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const numero = (v: string) => {
  const n = Number(v.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};
const subtotalFila = (f: FilaTBL13) => Math.round(numero(f.cantidad) * numero(f.costo) * 100) / 100;

/** LBL-10: los precios incluyen IGV (igual que la boleta). */
function desglose(filas: FilaTBL13[]) {
  const total = Math.round(filas.reduce((s, f) => s + subtotalFila(f), 0) * 100) / 100;
  const subtotal = Math.round((total / 1.18) * 100) / 100;
  return { total, subtotal, igv: Math.round((total - subtotal) * 100) / 100 };
}

function MensajeError({ error }: { error: ErrorApi }) {
  return (
    <p className="mensaje error">
      {error.codigo && <strong>{error.codigo}: </strong>}
      {error.mensaje}
    </p>
  );
}

export default function Proformas({ usuario }: { usuario?: Usuario }) {
  // ---- INT-084: listado
  const [proformas, setProformas] = useState<FilaProforma[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'' | Estado>('');
  const [cargado, setCargado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [errorLista, setErrorLista] = useState<ErrorApi | null>(null);
  const [detalle, setDetalle] = useState<Detalle | null>(null);
  const [eliminando, setEliminando] = useState<FilaProforma | null>(null);

  // ---- INT-083 / INT-085: formulario
  const [formAbierto, setFormAbierto] = useState(false);
  const [editando, setEditando] = useState<Detalle | null>(null);
  const [origen, setOrigen] = useState<'orden' | 'cliente'>('orden');
  const [ordenes, setOrdenes] = useState<OrdenPresupuestable[]>([]);
  const [ordenId, setOrdenId] = useState('');
  const [clientes, setClientes] = useState<ClienteOpcion[]>([]);
  const [buscaCliente, setBuscaCliente] = useState('');
  const [clienteId, setClienteId] = useState('');
  const [repuestos, setRepuestos] = useState<Repuesto[]>([]);
  const [filas, setFilas] = useState<FilaTBL13[]>([]);
  const [estado, setEstado] = useState<Estado>('PENDIENTE');
  const [nuevoRepuesto, setNuevoRepuesto] = useState({ productoId: '', cantidad: '1', costo: '' });
  const [nuevoServicio, setNuevoServicio] = useState({ descripcion: '', cantidad: '1', costo: '' });
  const [error, setError] = useState<ErrorApi | null>(null);
  const [guardando, setGuardando] = useState(false);

  const esGerente = usuario?.rol === 'GERENTE';

  const cargar = useCallback(async (q: string, e: '' | Estado) => {
    try {
      const params: Record<string, string> = {};
      if (q) params.q = q;
      if (e) params.estado = e;
      setProformas((await api.get<FilaProforma[]>('/proformas', { params })).data);
      setErrorLista(null);
    } catch (err) {
      setErrorLista(leerErrorApi(err));
    } finally {
      setCargado(true);
    }
  }, []);

  useEffect(() => {
    void cargar('', ''); // SEL-09 inicia en «TODOS»
  }, [cargar]);

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    void cargar(busqueda.trim(), filtroEstado);
  };
  const limpiarFiltros = () => {
    setBusqueda('');
    setFiltroEstado('');
    void cargar('', '');
  };

  const cargarCatalogos = async () => {
    const [o, r] = await Promise.all([
      api.get<OrdenPresupuestable[]>('/proformas/ordenes'),
      api.get<Repuesto[]>('/proformas/repuestos'),
    ]);
    setOrdenes(o.data);
    setRepuestos(r.data);
  };

  const reiniciarFormulario = () => {
    setFilas([]);
    setOrdenId('');
    setClienteId('');
    setBuscaCliente('');
    setClientes([]);
    setEstado('PENDIENTE');
    setNuevoRepuesto({ productoId: '', cantidad: '1', costo: '' });
    setNuevoServicio({ descripcion: '', cantidad: '1', costo: '' });
    setError(null);
  };

  /** Nueva proforma (INT-083). */
  const nueva = async () => {
    reiniciarFormulario();
    setEditando(null);
    setOrigen('orden');
    setAviso(null);
    setFormAbierto(true);
    try {
      await cargarCatalogos();
    } catch (err) {
      setError(leerErrorApi(err));
    }
  };

  /** BTN-03 Editar (INT-085): la orden queda bloqueada, partidas y estado editables. */
  const editar = async (id: number) => {
    reiniciarFormulario();
    setAviso(null);
    try {
      const [d] = await Promise.all([api.get<Detalle>(`/proformas/${id}`), cargarCatalogos()]);
      setEditando(d.data);
      setEstado(d.data.estado);
      setFilas(
        d.data.partidas.map((p) => ({
          tipo: p.tipo,
          productoId: p.productoId,
          codigo: p.codigo,
          descripcion: p.descripcion,
          cantidad: String(p.cantidad),
          costo: p.costoUnitario.toFixed(2),
        })),
      );
      setFormAbierto(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorLista(leerErrorApi(err));
    }
  };

  const verDetalle = async (id: number) => {
    try {
      setDetalle((await api.get<Detalle>(`/proformas/${id}`)).data);
    } catch (err) {
      setErrorLista(leerErrorApi(err));
    }
  };

  const buscarClientes = async () => {
    try {
      setClientes((await api.get<ClienteOpcion[]>('/proformas/clientes', { params: { q: buscaCliente.trim() } })).data);
    } catch (err) {
      setError(leerErrorApi(err));
    }
  };

  /** BTN-07 Agregar repuesto (SEL-05 + INP-09 + INP-24). */
  const agregarRepuesto = () => {
    const r = repuestos.find((x) => String(x.id) === nuevoRepuesto.productoId);
    if (!r) return setError({ codigo: 'MSG-13', mensaje: 'Seleccione el repuesto.' });
    if (!/^\d+$/.test(nuevoRepuesto.cantidad.trim()) || Number(nuevoRepuesto.cantidad) <= 0) {
      return setError({ codigo: 'MSG-13', mensaje: 'La cantidad debe ser un número entero mayor que cero.' });
    }
    if (filas.some((f) => f.productoId === r.id)) {
      return setError({ codigo: 'MSG-13', mensaje: `${r.nombre} ya está en la proforma. Modifique la cantidad en su fila.` });
    }
    setFilas([
      ...filas,
      {
        tipo: 'REPUESTO',
        productoId: r.id,
        codigo: r.codigo,
        descripcion: r.nombre,
        cantidad: nuevoRepuesto.cantidad.trim(),
        costo: nuevoRepuesto.costo.trim() || r.precioVenta.toFixed(2),
      },
    ]);
    setNuevoRepuesto({ productoId: '', cantidad: '1', costo: '' });
    setError(null);
  };

  /** BTN-07 Agregar servicio (SEL-08 en texto libre + INP-09 + INP-24). */
  const agregarServicio = () => {
    if (!nuevoServicio.descripcion.trim()) return setError({ codigo: 'MSG-13', mensaje: 'Ingrese la descripción del servicio.' });
    if (!/^\d+$/.test(nuevoServicio.cantidad.trim()) || Number(nuevoServicio.cantidad) <= 0) {
      return setError({ codigo: 'MSG-13', mensaje: 'La cantidad debe ser un número entero mayor que cero.' });
    }
    if (!nuevoServicio.costo.trim()) return setError({ codigo: 'MSG-13', mensaje: 'Ingrese el costo del servicio.' });
    setFilas([
      ...filas,
      {
        tipo: 'SERVICIO',
        productoId: null,
        codigo: null,
        descripcion: nuevoServicio.descripcion.trim(),
        cantidad: nuevoServicio.cantidad.trim(),
        costo: nuevoServicio.costo.trim(),
      },
    ]);
    setNuevoServicio({ descripcion: '', cantidad: '1', costo: '' });
    setError(null);
  };

  /** Copia a TBL-13 los repuestos ya imputados a la orden (ILA-0005), con su precio. */
  const cargarRepuestosDeOrden = async () => {
    const id = editando?.ordenId ?? (ordenId ? Number(ordenId) : null);
    if (!id) return setError({ codigo: 'MSG-13', mensaje: 'Seleccione primero la orden de servicio.' });
    try {
      const usados = (
        await api.get<Array<{ productoId: number; codigo: string; nombre: string; cantidad: number; precioUnitario: number }>>(
          `/proformas/ordenes/${id}/repuestos`,
        )
      ).data;
      const nuevas = usados
        .filter((u) => !filas.some((f) => f.productoId === u.productoId))
        .map<FilaTBL13>((u) => ({
          tipo: 'REPUESTO',
          productoId: u.productoId,
          codigo: u.codigo,
          descripcion: u.nombre,
          cantidad: String(u.cantidad),
          costo: u.precioUnitario.toFixed(2),
        }));
      setFilas([...filas, ...nuevas]);
      setError(
        usados.length === 0
          ? { mensaje: 'La orden aún no tiene repuestos registrados (se imputan en Órdenes de servicio → Repuestos).' }
          : null,
      );
    } catch (err) {
      setError(leerErrorApi(err));
    }
  };

  const cambiarFila = (i: number, campo: 'cantidad' | 'costo', valor: string) =>
    setFilas(filas.map((f, k) => (k === i ? { ...f, [campo]: valor } : f)));

  /** BTN-01 Guardar (registro o edición). */
  const guardar = async () => {
    setError(null);
    setGuardando(true);
    const items = filas.map((f) => ({
      tipo: f.tipo,
      productoId: f.productoId,
      descripcion: f.tipo === 'SERVICIO' ? f.descripcion : undefined,
      cantidad: f.cantidad,
      costoUnitario: f.costo,
    }));
    try {
      const r = editando
        ? await api.put<{ mensaje: string }>(`/proformas/${editando.id}`, { items, estado, version: editando.version })
        : await api.post<{ mensaje: string }>('/proformas', {
            items,
            ordenId: origen === 'orden' ? ordenId || null : null,
            clienteId: origen === 'cliente' ? clienteId || null : null,
          });
      setAviso(r.data.mensaje);
      setFormAbierto(false);
      setEditando(null);
      void cargar(busqueda.trim(), filtroEstado);
    } catch (err) {
      setError(leerErrorApi(err));
    } finally {
      setGuardando(false);
    }
  };

  /** ILA-0086: confirmación LBL-04 aceptada. */
  const confirmarEliminacion = async () => {
    if (!eliminando) return;
    try {
      const r = await api.delete<{ mensaje: string }>(`/proformas/${eliminando.id}`);
      setAviso(r.data.mensaje);
      void cargar(busqueda.trim(), filtroEstado);
    } catch (err) {
      setErrorLista(leerErrorApi(err));
    } finally {
      setEliminando(null);
    }
  };

  const totales = desglose(filas);
  const filaConError = error?.campo?.startsWith('item-') ? Number(error.campo.slice(5)) : null;
  const ordenElegida = ordenes.find((o) => String(o.id) === ordenId);

  return (
    <section>
      <div className="encabezado">
        <h2>Proformas</h2>
        {!formAbierto && <button onClick={() => void nueva()}>Nueva proforma</button>}
      </div>

      {aviso && <p className="mensaje exito">{aviso}</p>}

      {formAbierto && (
        <div className="tarjeta">
          <div className="encabezado">
            <h3>{editando ? `Editar proforma ${editando.nroProforma}` : 'Nueva proforma'}</h3>
            {editando && <span className={`estado ${editando.estado}`}>{ESTADO[editando.estado]}</span>}
          </div>

          {/* Origen: SEL-04 orden de servicio (o cliente, CU-VEN-01 paso 3) */}
          {editando ? (
            <p>
              {editando.nroOrden ? (
                <>
                  Orden <strong>{editando.nroOrden}</strong> (bloqueada) · {editando.cliente} · Placa {editando.placa ?? '—'}
                </>
              ) : (
                <>
                  Cliente <strong>{editando.cliente}</strong> {editando.documentoCliente && `· ${editando.documentoCliente}`}
                </>
              )}
            </p>
          ) : (
            <>
              <div className="pestanas-internas">
                <button className={origen === 'orden' ? '' : 'secundario'} onClick={() => setOrigen('orden')}>
                  Para una orden de servicio
                </button>
                <button className={origen === 'cliente' ? '' : 'secundario'} onClick={() => setOrigen('cliente')}>
                  Solo para un cliente
                </button>
              </div>
              {origen === 'orden' ? (
                <label className={error?.campo === 'ordenId' ? 'invalido' : ''}>
                  Orden de servicio <span className="sutil">(SEL-04)</span>
                  <select value={ordenId} onChange={(e) => setOrdenId(e.target.value)}>
                    <option value="">{ordenes.length ? 'Seleccione…' : 'No hay órdenes por presupuestar'}</option>
                    {ordenes.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.nroOrden} · {o.cliente} · {o.placa ?? 'sin placa'}
                      </option>
                    ))}
                  </select>
                  {ordenElegida && <span className="sutil">Cliente: {ordenElegida.cliente}</span>}
                </label>
              ) : (
                <div className="rejilla">
                  <label>
                    Buscar cliente <span className="sutil">(DNI, RUC o nombre)</span>
                    <input
                      value={buscaCliente}
                      onChange={(e) => setBuscaCliente(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), void buscarClientes())}
                    />
                  </label>
                  <label className={error?.campo === 'clienteId' ? 'invalido' : ''}>
                    Cliente
                    <select value={clienteId} onChange={(e) => setClienteId(e.target.value)} onFocus={() => !clientes.length && void buscarClientes()}>
                      <option value="">Seleccione…</option>
                      {clientes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nombre} {c.documento ? `· ${c.documento}` : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </>
          )}

          <h4 className="subtitulo">Agregar repuesto</h4>
          <div className="rejilla">
            <label>
              Repuesto <span className="sutil">(SEL-05)</span>
              <select
                value={nuevoRepuesto.productoId}
                onChange={(e) => setNuevoRepuesto({ ...nuevoRepuesto, productoId: e.target.value })}
              >
                <option value="">Seleccione…</option>
                {repuestos.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nombre} · {r.codigo} · {soles(r.precioVenta)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Cantidad <span className="sutil">(INP-09)</span>
              <input
                inputMode="numeric"
                value={nuevoRepuesto.cantidad}
                onChange={(e) => setNuevoRepuesto({ ...nuevoRepuesto, cantidad: e.target.value })}
              />
            </label>
            <label>
              Costo unitario ajustado <span className="sutil">(INP-24, opcional)</span>
              <input
                inputMode="decimal"
                placeholder="Precio de venta"
                value={nuevoRepuesto.costo}
                onChange={(e) => setNuevoRepuesto({ ...nuevoRepuesto, costo: e.target.value })}
              />
            </label>
            <div className="acciones">
              <button type="button" className="secundario" onClick={agregarRepuesto}>
                Agregar repuesto
              </button>
              {(editando?.ordenId || (origen === 'orden' && ordenId)) && (
                <button type="button" className="secundario" onClick={() => void cargarRepuestosDeOrden()}>
                  Cargar repuestos de la orden
                </button>
              )}
            </div>
          </div>

          <h4 className="subtitulo">Agregar servicio</h4>
          <div className="rejilla">
            <label>
              Servicio <span className="sutil">(SEL-08)</span>
              <input
                maxLength={200}
                placeholder="Ej.: Mano de obra de mantenimiento"
                value={nuevoServicio.descripcion}
                onChange={(e) => setNuevoServicio({ ...nuevoServicio, descripcion: e.target.value })}
              />
            </label>
            <label>
              Cantidad <span className="sutil">(INP-09)</span>
              <input
                inputMode="numeric"
                value={nuevoServicio.cantidad}
                onChange={(e) => setNuevoServicio({ ...nuevoServicio, cantidad: e.target.value })}
              />
            </label>
            <label>
              Costo unitario <span className="sutil">(INP-24)</span>
              <input
                inputMode="decimal"
                value={nuevoServicio.costo}
                onChange={(e) => setNuevoServicio({ ...nuevoServicio, costo: e.target.value })}
              />
            </label>
            <div className="acciones">
              <button type="button" className="secundario" onClick={agregarServicio}>
                Agregar servicio
              </button>
            </div>
          </div>

          {/* TBL-13 Detalle de proforma */}
          <div className="tabla-scroll">
            <table>
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Código</th>
                  <th>Descripción</th>
                  <th>Cantidad</th>
                  <th>Costo unitario</th>
                  <th>Subtotal</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filas.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="sutil">
                      Agregue repuestos o servicios al presupuesto.
                    </td>
                  </tr>
                ) : (
                  filas.map((f, i) => (
                    <tr key={`${f.tipo}-${f.productoId ?? f.descripcion}-${i}`} className={filaConError === i ? 'fila-error' : ''}>
                      <td>{f.tipo === 'REPUESTO' ? 'Repuesto' : 'Servicio'}</td>
                      <td>{f.codigo ?? '—'}</td>
                      <td className="ajustar">{f.descripcion}</td>
                      <td>
                        <input
                          className="cantidad-fila"
                          inputMode="numeric"
                          aria-label={`Cantidad de ${f.descripcion}`}
                          value={f.cantidad}
                          onChange={(e) => cambiarFila(i, 'cantidad', e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          className="cantidad-fila"
                          inputMode="decimal"
                          aria-label={`Costo de ${f.descripcion}`}
                          value={f.costo}
                          onChange={(e) => cambiarFila(i, 'costo', e.target.value)}
                        />
                      </td>
                      <td>{soles(subtotalFila(f))}</td>
                      <td>
                        <button type="button" className="secundario" onClick={() => setFilas(filas.filter((_, k) => k !== i))}>
                          Quitar
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {/* LBL-10 Costo total presupuestado */}
              <tfoot>
                <tr>
                  <td colSpan={5}>Op. gravada</td>
                  <td colSpan={2}>{soles(totales.subtotal)}</td>
                </tr>
                <tr>
                  <td colSpan={5}>IGV (18 %)</td>
                  <td colSpan={2}>{soles(totales.igv)}</td>
                </tr>
                <tr>
                  <th colSpan={5}>Costo total presupuestado</th>
                  <th colSpan={2}>{soles(totales.total)}</th>
                </tr>
              </tfoot>
            </table>
          </div>

          <label className={error?.campo === 'estado' ? 'invalido' : ''}>
            Estado <span className="sutil">(SEL-09)</span>
            <select value={estado} disabled={!editando} onChange={(e) => setEstado(e.target.value as Estado)}>
              {(Object.keys(ESTADO) as Estado[]).map((e) => (
                <option key={e} value={e}>
                  {ESTADO[e]}
                </option>
              ))}
            </select>
            {!editando && <span className="sutil">Toda proforma nueva se registra Pendiente.</span>}
            {editando && estado === 'APROBADA' && editando.nroOrden && (
              <span className="sutil">Al aprobarla, la orden {editando.nroOrden} pasará a Por entregar.</span>
            )}
          </label>

          {error && <MensajeError error={error} />}

          <div className="acciones">
            <button
              type="button"
              className="secundario"
              onClick={() => {
                setFormAbierto(false);
                setEditando(null);
              }}
              disabled={guardando}
            >
              Cancelar
            </button>
            <button type="button" onClick={() => void guardar()} disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </div>
      )}

      {/* INT-084: TBL-14 */}
      <div className="tarjeta">
        <form className="encabezado" onSubmit={buscar}>
          <h3>Proformas registradas</h3>
          <div className="filtros">
            <input
              placeholder="N.° de proforma u orden (INP-25)"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value as '' | Estado)}>
              <option value="">Todos los estados</option>
              {(Object.keys(ESTADO) as Estado[]).map((e) => (
                <option key={e} value={e}>
                  {ESTADO[e]}
                </option>
              ))}
            </select>
            <button type="submit">Buscar</button>
            <button type="button" className="secundario" onClick={limpiarFiltros}>
              Limpiar
            </button>
          </div>
        </form>
        {errorLista && <MensajeError error={errorLista} />}
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>N.° proforma</th>
                <th>Orden</th>
                <th>Cliente</th>
                <th>Fecha</th>
                <th>Total</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {cargado && proformas.length === 0 ? (
                <tr>
                  <td colSpan={7} className="sutil">
                    {busqueda || filtroEstado
                      ? 'MSG-14: No se encontraron proformas registradas con los criterios ingresados.'
                      : 'No hay proformas registradas.'}
                  </td>
                </tr>
              ) : (
                proformas.map((p) => (
                  <tr key={p.id}>
                    <td>{p.nroProforma}</td>
                    <td>{p.nroOrden ?? <span className="sutil">Sin orden</span>}</td>
                    <td>{p.cliente}</td>
                    <td>{new Date(p.fecha).toLocaleDateString('es-PE')}</td>
                    <td>{soles(p.total)}</td>
                    <td>
                      <span className={`estado ${p.estado}`}>{ESTADO[p.estado]}</span>
                      {p.facturada && <span className="sutil"> · facturada</span>}
                    </td>
                    <td className="acciones-fila">
                      <button className="secundario" onClick={() => void verDetalle(p.id)}>
                        Ver
                      </button>{' '}
                      {p.editable && (
                        <button className="secundario" onClick={() => void editar(p.id)}>
                          Editar
                        </button>
                      )}{' '}
                      {esGerente && p.eliminable && (
                        <button className="secundario" onClick={() => setEliminando(p)}>
                          Eliminar
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* INT_084_DETALLE: modal de solo lectura (RN-VEN-03) */}
      {detalle && (
        <div className="fondo-modal" onClick={() => setDetalle(null)}>
          <div className="modal amplio" role="dialog" aria-label="Detalle de la proforma" onClick={(e) => e.stopPropagation()}>
            <h3>
              Proforma {detalle.nroProforma} <span className={`estado ${detalle.estado}`}>{ESTADO[detalle.estado]}</span>
            </h3>
            <p className="sutil">
              {detalle.nroOrden ? `Orden ${detalle.nroOrden} · Placa ${detalle.placa ?? '—'} · ` : ''}
              {detalle.cliente} · {new Date(detalle.fecha).toLocaleString('es-PE')}
            </p>
            <table>
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Código</th>
                  <th>Descripción</th>
                  <th>Cantidad</th>
                  <th>Costo unitario</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {detalle.partidas.map((p, i) => (
                  <tr key={i}>
                    <td>{p.tipo === 'REPUESTO' ? 'Repuesto' : 'Servicio'}</td>
                    <td>{p.codigo ?? '—'}</td>
                    <td className="ajustar">{p.descripcion}</td>
                    <td>{p.cantidad}</td>
                    <td>{soles(p.costoUnitario)}</td>
                    <td>{soles(p.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={5}>Op. gravada</td>
                  <td>{soles(detalle.subtotal)}</td>
                </tr>
                <tr>
                  <td colSpan={5}>IGV (18 %)</td>
                  <td>{soles(detalle.igv)}</td>
                </tr>
                <tr>
                  <th colSpan={5}>Costo total presupuestado</th>
                  <th>{soles(detalle.total)}</th>
                </tr>
              </tfoot>
            </table>
            <div className="acciones">
              <button className="secundario" onClick={() => setDetalle(null)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LBL-04: confirmación de eliminación (ILA-0086) */}
      {eliminando && (
        <div className="fondo-modal" onClick={() => setEliminando(null)}>
          <div className="modal" role="dialog" aria-label="Confirmar eliminación" onClick={(e) => e.stopPropagation()}>
            <h3>Eliminar proforma</h3>
            <p>
              ¿Eliminar la proforma <strong>{eliminando.nroProforma}</strong> ({eliminando.cliente}, {soles(eliminando.total)})
              y todas sus partidas? Esta acción no se puede deshacer.
            </p>
            <div className="acciones">
              <button className="secundario" onClick={() => setEliminando(null)}>
                Cancelar
              </button>
              <button onClick={() => void confirmarEliminacion()}>Eliminar definitivamente</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
