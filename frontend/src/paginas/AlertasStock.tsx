import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, leerErrorApi, type ErrorApi } from "../api/cliente";
import type { AlertaStock, NivelSemaforo, Producto } from "../tipos";

/**
 * MOD-03 EDU-0012: umbral de stock, semáforo y alertas.
 *  - INT-049: configuración del umbral (SEL-27, INP-74; solo administrador).
 *  - INT-051: TBL-35 con SEL-28, BTN-13 Buscar y BTN-16 Limpiar.
 *  - INT-050 / INT-052: TBL-36 con las alertas generadas y resueltas por el sistema.
 */

const SEMAFORO: Record<NivelSemaforo, string> = {
  VERDE: "Verde",
  AMBAR: "Ámbar",
  ROJO: "Rojo",
  SIN_CONFIGURAR: "Sin configurar",
};
const ESTADO_ALERTA: Record<AlertaStock["estado"], string> = {
  ACTIVA: "Activa",
  RESUELTA: "Resuelta automáticamente",
  DESACTIVADA: "Desactivada manualmente",
};
const fecha = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("es-PE") : "—";

interface RespuestaEstado {
  filas: Producto[];
  mensaje?: { codigo: string; mensaje: string };
}

export default function AlertasStockPanel({ esAdmin }: { esAdmin: boolean }) {
  const [filas, setFilas] = useState<Producto[]>([]);
  const [alertas, setAlertas] = useState<AlertaStock[]>([]);
  const [color, setColor] = useState("");
  const [vacio, setVacio] = useState<string | null>(null); // MSG-137
  const [cargado, setCargado] = useState(false);
  const [errorListado, setErrorListado] = useState<string | null>(null);

  const [editando, setEditando] = useState(false);
  const [bloqueado, setBloqueado] = useState(false); // SEL-27 bloqueado al editar
  const [form, setForm] = useState({ productoId: "", umbral: "" });
  const [error, setError] = useState<ErrorApi | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async (filtro: string) => {
    try {
      const [estado, historial] = await Promise.all([
        api.get<RespuestaEstado>("/inventario/umbrales", {
          params: filtro ? { color: filtro } : {},
        }),
        api.get<AlertaStock[]>("/inventario/alertas"),
      ]);
      setFilas(estado.data.filas);
      setVacio(
        estado.data.mensaje
          ? `${estado.data.mensaje.codigo}: ${estado.data.mensaje.mensaje}`
          : null,
      );
      setAlertas(historial.data);
      setErrorListado(null);
    } catch (err) {
      setErrorListado(leerErrorApi(err).mensaje);
    } finally {
      setCargado(true);
    }
  }, []);

  useEffect(() => {
    void cargar("");
  }, [cargar]);

  const abrir = (p: Producto | null) => {
    setError(null);
    setExito(null);
    setAviso(null);
    setBloqueado(p !== null);
    setForm({
      productoId: p ? String(p.id) : "",
      umbral: p?.stockMinimo != null ? String(p.stockMinimo) : "",
    });
    setEditando(true);
  };

  // BTN-01 Guardar
  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setGuardando(true);
    try {
      const r = await api.put<{
        mensaje: string;
        notificacion: { codigo: string; mensaje: string } | null;
      }>("/inventario/umbrales", form);
      setExito(r.data.mensaje); // MSG-135
      setAviso(
        r.data.notificacion
          ? `${r.data.notificacion.codigo}: ${r.data.notificacion.mensaje}`
          : null,
      );
      setEditando(false);
      await cargar(color);
    } catch (err) {
      setError(leerErrorApi(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      {exito && <p className="mensaje exito">{exito}</p>}
      {aviso && <p className="mensaje alerta">{aviso}</p>}

      <div className="tarjeta">
        <h3>Estado de stock</h3>
        <div className="acciones izquierda">
          <label>
            Nivel de stock
            <select value={color} onChange={(e) => setColor(e.target.value)}>
              <option value="">Todos</option>
              <option value="VERDE">Verde</option>
              <option value="AMBAR">Ámbar</option>
              <option value="ROJO">Rojo</option>
            </select>
          </label>
          <button onClick={() => void cargar(color)}>Buscar</button>
          <button
            className="secundario"
            onClick={() => {
              setColor("");
              void cargar("");
            }}
          >
            Limpiar filtros
          </button>
          {esAdmin && !editando && (
            <button className="secundario" onClick={() => abrir(null)}>
              Configurar umbral
            </button>
          )}
        </div>

        {editando && (
          <form onSubmit={guardar} noValidate>
            <div className="rejilla">
              <label
                className={error?.campo === "productoId" ? "invalido" : ""}
              >
                Producto
                <select
                  value={form.productoId}
                  disabled={bloqueado}
                  onChange={(e) =>
                    setForm({ ...form, productoId: e.target.value })
                  }
                >
                  <option value="">Seleccione…</option>
                  {filas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.codigo} · {p.nombre}
                    </option>
                  ))}
                </select>
              </label>
              <label className={error?.campo === "umbral" ? "invalido" : ""}>
                Umbral mínimo
                <input
                  inputMode="numeric"
                  value={form.umbral}
                  onChange={(e) => setForm({ ...form, umbral: e.target.value })}
                />
              </label>
            </div>
            {error && (
              <p className="mensaje error">
                {error.codigo && <strong>{error.codigo}: </strong>}
                {error.mensaje}
              </p>
            )}
            <div className="acciones izquierda">
              <button type="submit" disabled={guardando}>
                {guardando ? "Guardando…" : "Guardar"}
              </button>
              <button
                type="button"
                className="secundario"
                onClick={() => setEditando(false)}
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        {errorListado && <p className="mensaje error">{errorListado}</p>}
        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Stock actual</th>
                <th>Umbral mínimo</th>
                <th>Semáforo</th>
                {esAdmin && <th></th>}
              </tr>
            </thead>
            <tbody>
              {!cargado && (
                <tr>
                  <td colSpan={5}>Cargando…</td>
                </tr>
              )}
              {cargado && filas.length === 0 && (
                <tr>
                  <td colSpan={5}>
                    {vacio ?? "No hay productos registrados."}
                  </td>
                </tr>
              )}
              {filas.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.codigo} · {p.nombre}
                  </td>
                  <td>{p.stockActual}</td>
                  <td>{p.stockMinimo ?? "—"}</td>
                  <td>
                    <span className={`semaforo ${p.semaforo}`}>
                      {SEMAFORO[p.semaforo]}
                    </span>
                  </td>
                  {esAdmin && (
                    <td>
                      <button className="secundario" onClick={() => abrir(p)}>
                        Editar
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="tarjeta">
        <h3>Alertas de stock mínimo</h3>
        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Stock al alertar</th>
                <th>Umbral</th>
                <th>Generada</th>
                <th>Resuelta</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {cargado && alertas.length === 0 && (
                <tr>
                  <td colSpan={6}>Aún no se generó ninguna alerta.</td>
                </tr>
              )}
              {alertas.map((a) => (
                <tr key={a.id}>
                  <td>{a.producto}</td>
                  <td>{a.stock}</td>
                  <td>{a.umbral}</td>
                  <td>{fecha(a.fechaGeneracion)}</td>
                  <td>{fecha(a.fechaResolucion)}</td>
                  <td>{ESTADO_ALERTA[a.estado]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
