import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, leerErrorApi, type ErrorApi } from "../api/cliente";
import AlertasStockPanel from "./AlertasStock";
import VentaRepuestos from "../componentes/VentaRepuestos";
import type {
  Categoria,
  MovimientoKardex,
  NivelSemaforo,
  Producto,
  TipoCategoria,
  Usuario,
} from "../tipos";

/**
 * MOD-03 Inventario y Repuestos.
 *  - INT-055 / TBL-47: inventario con INP-96, SEL-42, BTN-13 Buscar, BTN-16 Limpiar y semáforo LBL-33 (CU-INV-06).
 *  - MOD-23 / TBL-48: kardex del producto (BTN-96 Ver historial).
 *  - INT-053: entrada de producto existente o nuevo con CHK-02 (CU-INV-04, solo administrador).
 *  - INT-054: salida hacia mecánico o cliente (CU-INV-05, administrador o vendedor).
 *  - INT-035 / TBL-27: categorías (CU-INV-01 a CU-INV-03, solo administrador).
 */

const TIPOS: Record<TipoCategoria, string> = {
  MOTOS: "Motos",
  REPUESTOS: "Repuestos",
  ACCESORIOS: "Accesorios",
  SERVICIOS_TALLER: "Servicios de taller",
};
const SEMAFORO: Record<NivelSemaforo, string> = {
  VERDE: "Óptimo",
  AMBAR: "Preventivo",
  ROJO: "Crítico",
  SIN_CONFIGURAR: "Sin configurar",
};
const conSub = (t: string) => t === "REPUESTOS" || t === "ACCESORIOS";
const fechaHora = (iso: string) => new Date(iso).toLocaleString("es-PE");

type Vista = "productos" | "categorias" | "alertas" | "ventas";
type Panel = null | "entrada" | "salida";

const ENTRADA_VACIA = {
  esNuevo: false,
  productoId: "",
  cantidad: "",
  observacion: "",
  nombre: "",
  descripcion: "",
  categoriaId: "",
  stockMinimo: "",
  codigoBarras: "",
  precioVenta: "",
};
const SALIDA_VACIA = {
  productoId: "",
  destinoTipo: "",
  destinoId: "",
  cantidad: "",
  observacion: "",
};
const CATEGORIA_VACIA = {
  nombre: "",
  tipo: "",
  subcategoria: "",
  descripcion: "",
};

function MensajeError({ error }: { error: ErrorApi | null }) {
  if (!error) return null;
  return (
    <p className="mensaje error">
      {error.codigo && <strong>{error.codigo}: </strong>}
      {error.mensaje}
    </p>
  );
}

export default function Inventario({ usuario }: { usuario?: Usuario }) {
  const esAdmin = usuario?.rol === "GERENTE";
  const puedeSacar = esAdmin || usuario?.rol === "VENDEDOR";

  const [vista, setVista] = useState<Vista>("productos");
  const [exito, setExito] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null); // MSG-170

  // TBL-47 y filtros
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("");
  const [errorListado, setErrorListado] = useState<string | null>(null);
  const [cargado, setCargado] = useState(false);

  // Formularios
  const [panel, setPanel] = useState<Panel>(null);
  const [entrada, setEntrada] = useState(ENTRADA_VACIA);
  const [salida, setSalida] = useState(SALIDA_VACIA);
  const [destinatarios, setDestinatarios] = useState<
    Array<{ id: number; nombre: string }>
  >([]);
  const [error, setError] = useState<ErrorApi | null>(null);
  const [guardando, setGuardando] = useState(false);

  // Kardex (MOD-23)
  const [kardex, setKardex] = useState<{
    producto: Producto;
    movimientos: MovimientoKardex[];
  } | null>(null);

  // Categorías
  const [editandoCategoria, setEditandoCategoria] = useState<Categoria | null>(
    null,
  );
  const [formCategoria, setFormCategoria] = useState(CATEGORIA_VACIA);
  const [mostrarCategoria, setMostrarCategoria] = useState(false);
  const [eliminando, setEliminando] = useState<Categoria | null>(null);

  const cargarProductos = useCallback(
    async (texto: string, categoriaId: string) => {
      try {
        const params: Record<string, string> = {};
        if (texto) params.q = texto;
        if (categoriaId) params.categoriaId = categoriaId;
        setProductos(
          (await api.get<Producto[]>("/inventario/productos", { params })).data,
        );
        setErrorListado(null);
      } catch (err) {
        setErrorListado(leerErrorApi(err).mensaje);
      } finally {
        setCargado(true);
      }
    },
    [],
  );

  const cargarCategorias = useCallback(async () => {
    try {
      setCategorias(
        (await api.get<Categoria[]>("/inventario/categorias")).data,
      );
    } catch (err) {
      setErrorListado(leerErrorApi(err).mensaje);
    }
  }, []);

  useEffect(() => {
    void cargarCategorias();
    void cargarProductos("", "");
  }, [cargarCategorias, cargarProductos]);

  const recargar = async () => {
    await Promise.all([
      cargarProductos(busqueda.trim(), filtroCategoria),
      cargarCategorias(),
    ]);
  };

  const abrirPanel = (p: Panel, productoId?: number) => {
    setExito(null);
    setAviso(null);
    setError(null);
    setEntrada({
      ...ENTRADA_VACIA,
      productoId: productoId ? String(productoId) : "",
    });
    setSalida({
      ...SALIDA_VACIA,
      productoId: productoId ? String(productoId) : "",
    });
    setDestinatarios([]);
    setPanel(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cerrarPanel = () => {
    setPanel(null);
    setError(null);
  };

  // SEL-43 -> SEL-44: carga la nómina según el destino
  const elegirDestino = async (tipo: string) => {
    setSalida((s) => ({ ...s, destinoTipo: tipo, destinoId: "" }));
    setDestinatarios([]);
    if (!tipo) return;
    try {
      setDestinatarios(
        (await api.get("/inventario/destinatarios", { params: { tipo } })).data,
      );
    } catch (err) {
      setError(leerErrorApi(err));
    }
  };

  // BTN-94 Registrar entrada / BTN-95 Registrar salida
  const registrar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setGuardando(true);
    try {
      const r =
        panel === "entrada"
          ? await api.post<{ mensaje: string }>("/inventario/entradas", entrada)
          : await api.post<{
              mensaje: string;
              alerta?: { codigo: string; mensaje: string };
            }>("/inventario/salidas", salida);
      setExito(r.data.mensaje); // MSG-165 / MSG-169
      const { alerta, notificacion } = r.data as {
        alerta?: { codigo: string; mensaje: string };
        notificacion?: { codigo: string; mensaje: string } | null;
      };
      const avisos = [alerta, notificacion].filter(Boolean) as {
        codigo: string;
        mensaje: string;
      }[];
      // MSG-170, MSG-136 y MSG-174
      setAviso(
        avisos.length
          ? avisos.map((a) => `${a.codigo}: ${a.mensaje}`).join(" ")
          : null,
      );
      setPanel(null);
      await recargar();
    } catch (err) {
      setError(leerErrorApi(err));
    } finally {
      setGuardando(false);
    }
  };

  const verKardex = async (p: Producto) => {
    try {
      setKardex((await api.get(`/inventario/productos/${p.id}/kardex`)).data);
    } catch (err) {
      setErrorListado(leerErrorApi(err).mensaje);
    }
  };

  // ---------------- Categorías ----------------
  const abrirCategoria = (c: Categoria | null) => {
    setExito(null);
    setError(null);
    setEditandoCategoria(c);
    setFormCategoria(
      c
        ? {
            nombre: c.nombre,
            tipo: c.tipo,
            subcategoria: c.subcategoria ?? "",
            descripcion: c.descripcion ?? "",
          }
        : CATEGORIA_VACIA,
    );
    setMostrarCategoria(true);
  };

  const guardarCategoria = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setGuardando(true);
    try {
      const r = editandoCategoria
        ? await api.put<{ mensaje: string }>(
            `/inventario/categorias/${editandoCategoria.id}`,
            {
              ...formCategoria,
              version: editandoCategoria.version,
            },
          )
        : await api.post<{ mensaje: string }>(
            "/inventario/categorias",
            formCategoria,
          );
      setExito(r.data.mensaje);
      setMostrarCategoria(false);
      setEditandoCategoria(null);
      await recargar();
    } catch (err) {
      setError(leerErrorApi(err)); // MSG-103 a MSG-106
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEliminacion = async () => {
    if (!eliminando) return;
    setError(null);
    try {
      const r = await api.delete<{ mensaje: string }>(
        `/inventario/categorias/${eliminando.id}`,
      );
      setEliminando(null);
      setExito(r.data.mensaje);
      await recargar();
    } catch (err) {
      setError(leerErrorApi(err));
    }
  };

  const categoriasProducto = categorias.filter((c) => conSub(c.tipo));
  const productoSalida = productos.find(
    (p) => String(p.id) === salida.productoId,
  );

  return (
    <section>
      <div className="encabezado">
        <h2>Inventario y repuestos</h2>
        <div className="pestanas-internas">
          <button
            className={vista === "productos" ? "" : "secundario"}
            onClick={() => {
              setVista("productos");
              setExito(null);
              setAviso(null);
              setError(null);
            }}
          >
            Productos
          </button>
          <button
            className={vista === "categorias" ? "" : "secundario"}
            onClick={() => {
              setVista("categorias");
              setExito(null);
              setAviso(null);
              setError(null);
            }}
          >
            Categorías
          </button>
          <button
            className={vista === "alertas" ? "" : "secundario"}
            onClick={() => {
              setVista("alertas");
              setExito(null);
              setAviso(null);
              setError(null);
            }}
          >
            Alertas de stock
          </button>
          {puedeSacar && (
            <button
              className={vista === "ventas" ? "" : "secundario"}
              onClick={() => {
                setVista("ventas");
                setExito(null);
                setAviso(null);
                setError(null);
              }}
            >
              Venta de repuestos
            </button>
          )}
        </div>
      </div>

      {exito && <p className="mensaje exito">{exito}</p>}
      {aviso && <p className="mensaje alerta">{aviso}</p>}

      {vista === "productos" && (
        <>
          <div className="acciones izquierda">
            {esAdmin && panel === null && (
              <button onClick={() => abrirPanel("entrada")}>
                Registrar entrada
              </button>
            )}
            {puedeSacar && panel === null && (
              <button
                className="secundario"
                onClick={() => abrirPanel("salida")}
              >
                Registrar salida
              </button>
            )}
          </div>

          {panel === "entrada" && (
            <form className="tarjeta" onSubmit={registrar} noValidate>
              <h3>Entrada de producto al almacén</h3>
              <label className="casilla separada">
                <input
                  type="checkbox"
                  checked={entrada.esNuevo}
                  onChange={(e) =>
                    setEntrada({ ...entrada, esNuevo: e.target.checked })
                  }
                />
                Es producto nuevo (CHK-02)
              </label>
              <div className="rejilla">
                {!entrada.esNuevo ? (
                  <label
                    className={error?.campo === "productoId" ? "invalido" : ""}
                  >
                    Producto
                    <select
                      value={entrada.productoId}
                      onChange={(e) =>
                        setEntrada({ ...entrada, productoId: e.target.value })
                      }
                    >
                      <option value="">Seleccione…</option>
                      {productos.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.codigo} · {p.nombre} (stock {p.stockActual})
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <>
                    <label
                      className={error?.campo === "nombre" ? "invalido" : ""}
                    >
                      Nombre
                      <input
                        maxLength={120}
                        value={entrada.nombre}
                        onChange={(e) =>
                          setEntrada({ ...entrada, nombre: e.target.value })
                        }
                      />
                    </label>
                    <label
                      className={
                        error?.campo === "categoriaId" ? "invalido" : ""
                      }
                    >
                      Categoría
                      <select
                        value={entrada.categoriaId}
                        onChange={(e) =>
                          setEntrada({
                            ...entrada,
                            categoriaId: e.target.value,
                          })
                        }
                      >
                        <option value="">Seleccione…</option>
                        {categoriasProducto.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre} (
                            {c.subcategoria === "ACCESORIO"
                              ? "Accesorio"
                              : "Repuesto"}
                            )
                          </option>
                        ))}
                      </select>
                    </label>
                    <label
                      className={
                        error?.campo === "codigoBarras" ? "invalido" : ""
                      }
                    >
                      <span>
                        Código de barras / QR{" "}
                        <span className="sutil">(opcional)</span>
                      </span>
                      <input
                        placeholder="Escanee o digite"
                        value={entrada.codigoBarras}
                        onChange={(e) =>
                          setEntrada({
                            ...entrada,
                            codigoBarras: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label
                      className={
                        error?.campo === "stockMinimo" ? "invalido" : ""
                      }
                    >
                      <span>
                        Stock mínimo <span className="sutil">(opcional)</span>
                      </span>
                      <input
                        inputMode="numeric"
                        value={entrada.stockMinimo}
                        onChange={(e) =>
                          setEntrada({
                            ...entrada,
                            stockMinimo: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label
                      className={
                        error?.campo === "precioVenta" ? "invalido" : ""
                      }
                    >
                      <span>
                        Precio de venta S/{" "}
                        <span className="sutil">(opcional)</span>
                      </span>
                      <input
                        inputMode="decimal"
                        placeholder="0.00"
                        value={entrada.precioVenta}
                        onChange={(e) =>
                          setEntrada({
                            ...entrada,
                            precioVenta: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label
                      className={
                        error?.campo === "descripcion" ? "invalido" : ""
                      }
                    >
                      <span>
                        Descripción <span className="sutil">(opcional)</span>
                      </span>
                      <input
                        maxLength={300}
                        value={entrada.descripcion}
                        onChange={(e) =>
                          setEntrada({
                            ...entrada,
                            descripcion: e.target.value,
                          })
                        }
                      />
                    </label>
                  </>
                )}
                <label
                  className={error?.campo === "cantidad" ? "invalido" : ""}
                >
                  {entrada.esNuevo ? "Cantidad inicial" : "Cantidad ingresada"}
                  <input
                    inputMode="numeric"
                    value={entrada.cantidad}
                    onChange={(e) =>
                      setEntrada({ ...entrada, cantidad: e.target.value })
                    }
                  />
                </label>
                <label
                  className={error?.campo === "observacion" ? "invalido" : ""}
                >
                  <span>
                    Referencia <span className="sutil">(proveedor, guía)</span>
                  </span>
                  <input
                    maxLength={200}
                    value={entrada.observacion}
                    onChange={(e) =>
                      setEntrada({ ...entrada, observacion: e.target.value })
                    }
                  />
                </label>
              </div>
              <MensajeError error={error} />
              <div className="acciones">
                <button
                  type="button"
                  className="secundario"
                  onClick={cerrarPanel}
                  disabled={guardando}
                >
                  Cancelar
                </button>
                <button type="submit" disabled={guardando}>
                  {guardando ? "Registrando…" : "Registrar entrada"}
                </button>
              </div>
            </form>
          )}

          {panel === "salida" && (
            <form className="tarjeta" onSubmit={registrar} noValidate>
              <h3>Salida de producto del almacén</h3>
              <div className="rejilla">
                <label
                  className={error?.campo === "productoId" ? "invalido" : ""}
                >
                  Producto
                  <select
                    value={salida.productoId}
                    onChange={(e) =>
                      setSalida({ ...salida, productoId: e.target.value })
                    }
                  >
                    <option value="">Seleccione…</option>
                    {productos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.codigo} · {p.nombre}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Stock disponible
                  <input
                    disabled
                    value={
                      productoSalida
                        ? `${productoSalida.stockActual} unidades`
                        : "—"
                    }
                  />
                </label>
                <label
                  className={error?.campo === "destinoTipo" ? "invalido" : ""}
                >
                  Destino
                  <select
                    value={salida.destinoTipo}
                    onChange={(e) => void elegirDestino(e.target.value)}
                  >
                    <option value="">Seleccione…</option>
                    <option value="MECANICO">Mecánico (taller)</option>
                    <option value="CLIENTE">Cliente (mostrador)</option>
                  </select>
                </label>
                <label
                  className={error?.campo === "destinoId" ? "invalido" : ""}
                >
                  Destinatario
                  <select
                    value={salida.destinoId}
                    disabled={!salida.destinoTipo}
                    onChange={(e) =>
                      setSalida({ ...salida, destinoId: e.target.value })
                    }
                  >
                    <option value="">Seleccione…</option>
                    {destinatarios.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nombre}
                      </option>
                    ))}
                  </select>
                </label>
                <label
                  className={error?.campo === "cantidad" ? "invalido" : ""}
                >
                  Cantidad a retirar
                  <input
                    inputMode="numeric"
                    value={salida.cantidad}
                    onChange={(e) =>
                      setSalida({ ...salida, cantidad: e.target.value })
                    }
                  />
                </label>
                <label>
                  <span>
                    Observación <span className="sutil">(opcional)</span>
                  </span>
                  <input
                    maxLength={200}
                    value={salida.observacion}
                    onChange={(e) =>
                      setSalida({ ...salida, observacion: e.target.value })
                    }
                  />
                </label>
              </div>
              <MensajeError error={error} />
              <div className="acciones">
                <button
                  type="button"
                  className="secundario"
                  onClick={cerrarPanel}
                  disabled={guardando}
                >
                  Cancelar
                </button>
                <button type="submit" disabled={guardando}>
                  {guardando ? "Registrando…" : "Registrar salida"}
                </button>
              </div>
            </form>
          )}

          <div className="tarjeta">
            <div className="encabezado">
              <h3>Existencias</h3>
              <form
                className="busqueda"
                onSubmit={(e) => {
                  e.preventDefault();
                  void cargarProductos(busqueda.trim(), filtroCategoria);
                }}
              >
                <input
                  placeholder="Nombre, código o código de barras"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
                <select
                  value={filtroCategoria}
                  onChange={(e) => setFiltroCategoria(e.target.value)}
                >
                  <option value="">Todas las categorías</option>
                  {categoriasProducto.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
                <button type="submit">Buscar</button>
                <button
                  type="button"
                  className="secundario"
                  onClick={() => {
                    setBusqueda("");
                    setFiltroCategoria("");
                    void cargarProductos("", "");
                  }}
                >
                  Limpiar
                </button>
              </form>
            </div>
            {errorListado && <p className="mensaje error">{errorListado}</p>}
            <div className="tabla-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th>Stock</th>
                    <th>Mínimo</th>
                    <th>Precio</th>
                    <th>Semáforo</th>
                    <th>Cód. barras</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {productos.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="sutil">
                        {!cargado
                          ? "Cargando…"
                          : busqueda || filtroCategoria
                            ? "MSG-171: No se encontraron productos que coincidan con la búsqueda."
                            : "MSG-172: No hay productos registrados en el inventario."}
                      </td>
                    </tr>
                  ) : (
                    productos.map((p) => (
                      <tr key={p.id}>
                        <td>{p.codigo}</td>
                        <td className="ajustar nombre-producto">
                          {p.nombre}
                          <br />
                          <span className="sutil">
                            {p.tipoProducto === "ACCESORIO"
                              ? "Accesorio"
                              : "Repuesto"}
                          </span>
                        </td>
                        <td>{p.categoria}</td>
                        <td>
                          <strong>{p.stockActual}</strong>
                        </td>
                        <td>{p.stockMinimo ?? "—"}</td>
                        <td>S/ {p.precioVenta.toFixed(2)}</td>
                        <td>
                          <span className={`semaforo ${p.semaforo}`}>
                            {SEMAFORO[p.semaforo]}
                          </span>
                        </td>
                        <td>{p.codigoBarras ?? "—"}</td>
                        <td>
                          <button
                            className="secundario"
                            onClick={() => void verKardex(p)}
                          >
                            Kardex
                          </button>
                          {esAdmin && (
                            <button
                              className="secundario"
                              disabled={panel !== null}
                              onClick={() => abrirPanel("entrada", p.id)}
                            >
                              Entrada
                            </button>
                          )}
                          {puedeSacar && (
                            <button
                              className="secundario"
                              disabled={panel !== null || p.stockActual === 0}
                              onClick={() => abrirPanel("salida", p.id)}
                            >
                              Salida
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
        </>
      )}

      {vista === "alertas" && <AlertasStockPanel esAdmin={esAdmin} />}

      {vista === "ventas" && <VentaRepuestos alVender={recargar} />}

      {vista === "categorias" && (
        <>
          {esAdmin && !mostrarCategoria && (
            <div className="acciones izquierda">
              <button onClick={() => abrirCategoria(null)}>
                Nueva categoría
              </button>
            </div>
          )}

          {mostrarCategoria && (
            <form className="tarjeta" onSubmit={guardarCategoria} noValidate>
              <h3>
                {editandoCategoria
                  ? `Editar categoría ${editandoCategoria.nombre}`
                  : "Nueva categoría"}
              </h3>
              <div className="rejilla">
                <label className={error?.campo === "nombre" ? "invalido" : ""}>
                  Nombre
                  <input
                    maxLength={80}
                    value={formCategoria.nombre}
                    onChange={(e) =>
                      setFormCategoria({
                        ...formCategoria,
                        nombre: e.target.value,
                      })
                    }
                  />
                </label>
                <label className={error?.campo === "tipo" ? "invalido" : ""}>
                  Tipo
                  <select
                    value={formCategoria.tipo}
                    onChange={(e) =>
                      // 4.a / 5.a: al pasar a Motos o Servicios se limpia la subcategoría
                      setFormCategoria({
                        ...formCategoria,
                        tipo: e.target.value,
                        subcategoria: conSub(e.target.value)
                          ? formCategoria.subcategoria
                          : "",
                      })
                    }
                  >
                    <option value="">Seleccione…</option>
                    {Object.entries(TIPOS).map(([v, t]) => (
                      <option key={v} value={v}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
                {conSub(formCategoria.tipo) && (
                  <label
                    className={
                      error?.campo === "subcategoria" ? "invalido" : ""
                    }
                  >
                    Subcategoría
                    <select
                      value={formCategoria.subcategoria}
                      onChange={(e) =>
                        setFormCategoria({
                          ...formCategoria,
                          subcategoria: e.target.value,
                        })
                      }
                    >
                      <option value="">Seleccione…</option>
                      <option value="REPUESTO">Repuesto</option>
                      <option value="ACCESORIO">Accesorio</option>
                    </select>
                  </label>
                )}
                <label>
                  <span>
                    Descripción <span className="sutil">(opcional)</span>
                  </span>
                  <input
                    maxLength={300}
                    value={formCategoria.descripcion}
                    onChange={(e) =>
                      setFormCategoria({
                        ...formCategoria,
                        descripcion: e.target.value,
                      })
                    }
                  />
                </label>
              </div>
              <MensajeError error={error} />
              <div className="acciones">
                <button
                  type="button"
                  className="secundario"
                  disabled={guardando}
                  onClick={() => {
                    setMostrarCategoria(false);
                    setError(null);
                  }}
                >
                  Cancelar
                </button>
                <button type="submit" disabled={guardando}>
                  {guardando ? "Guardando…" : "Guardar"}
                </button>
              </div>
            </form>
          )}

          <div className="tarjeta">
            <h3>Categorías de productos y servicios</h3>
            <div className="tabla-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Tipo</th>
                    <th>Subcategoría</th>
                    <th>Descripción</th>
                    <th>Productos</th>
                    {esAdmin && <th></th>}
                  </tr>
                </thead>
                <tbody>
                  {categorias.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="sutil">
                        No hay categorías registradas.
                      </td>
                    </tr>
                  ) : (
                    categorias.map((c) => (
                      <tr key={c.id}>
                        <td>{c.nombre}</td>
                        <td>{TIPOS[c.tipo]}</td>
                        <td>
                          {c.subcategoria === "REPUESTO"
                            ? "Repuesto"
                            : c.subcategoria === "ACCESORIO"
                              ? "Accesorio"
                              : "—"}
                        </td>
                        <td className="ajustar">{c.descripcion ?? "—"}</td>
                        <td>{c.productos}</td>
                        {esAdmin && (
                          <td>
                            <button
                              className="secundario"
                              disabled={mostrarCategoria}
                              onClick={() => abrirCategoria(c)}
                            >
                              Editar
                            </button>
                            <button
                              className="secundario"
                              onClick={() => {
                                setError(null);
                                setEliminando(c);
                              }}
                            >
                              Eliminar
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* MOD-23: kardex del producto (TBL-48) */}
      {kardex && (
        <div className="fondo-modal" onClick={() => setKardex(null)}>
          <div
            className="modal amplio"
            role="dialog"
            aria-label="Kardex"
            onClick={(e) => e.stopPropagation()}
          >
            <h3>
              Kardex de {kardex.producto.nombre}{" "}
              <span className={`semaforo ${kardex.producto.semaforo}`}>
                Stock {kardex.producto.stockActual} ·{" "}
                {SEMAFORO[kardex.producto.semaforo]}
              </span>
            </h3>
            {kardex.movimientos.length === 0 ? (
              <p className="aviso">
                MSG-173: El producto no registra movimientos.
              </p>
            ) : (
              <div className="tabla-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Movimiento</th>
                      <th>Cantidad</th>
                      <th>Saldo</th>
                      <th>Destino / referencia</th>
                      <th>Responsable</th>
                    </tr>
                  </thead>
                  <tbody>
                    {kardex.movimientos.map((m) => (
                      <tr key={m.id}>
                        <td>{fechaHora(m.fecha)}</td>
                        <td>
                          <span className={`estado ${m.tipo}`}>
                            {m.tipo === "ENTRADA" ? "Entrada" : "Salida"}
                          </span>
                        </td>
                        <td>
                          {m.tipo === "ENTRADA"
                            ? `+${m.cantidad}`
                            : `−${m.cantidad}`}
                        </td>
                        <td>{m.stockResultante}</td>
                        <td className="ajustar">
                          {m.ordenServicio
                            ? m.tipo === "ENTRADA"
                              ? `Devolución de la orden ${m.ordenServicio}`
                              : `Orden de servicio ${m.ordenServicio}`
                            : m.destino
                              ? `${m.destinoTipo === "MECANICO" ? "Mecánico" : "Cliente"}: ${m.destino}`
                              : (m.observacion ?? "—")}
                          {m.destino && m.observacion && (
                            <span className="sutil"> · {m.observacion}</span>
                          )}
                        </td>
                        <td>{m.usuario}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="acciones">
              <button onClick={() => setKardex(null)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmación de borrado físico (CU-INV-03) */}
      {eliminando && (
        <div className="fondo-modal" onClick={() => setEliminando(null)}>
          <div
            className="modal"
            role="dialog"
            aria-label="Eliminar categoría"
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Eliminar categoría</h3>
            <p>
              ¿Eliminar definitivamente la categoría «{eliminando.nombre}»? Esta
              acción no se puede deshacer.
            </p>
            <MensajeError error={error} />
            <div className="acciones">
              <button
                className="secundario"
                onClick={() => setEliminando(null)}
              >
                Cancelar
              </button>
              <button onClick={() => void confirmarEliminacion()}>
                Eliminar definitivamente
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
