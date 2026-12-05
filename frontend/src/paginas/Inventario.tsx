import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ConfirmDialog } from "@/componentes/ConfirmDialog";
import {
  CATEGORIA_VACIA,
  FormularioCategoria,
  ListadoCategorias,
} from "@/componentes/InventarioCategorias";
import { conSub, MensajeError } from "@/componentes/InventarioComun";
import { ModalKardex } from "@/componentes/InventarioKardex";
import {
  ENTRADA_VACIA,
  FormularioEntrada,
  FormularioSalida,
  SALIDA_VACIA,
} from "@/componentes/InventarioMovimientos";
import { ListadoProductos } from "@/componentes/InventarioProductos";
import { Mensaje } from "@/componentes/Mensaje";
import { PageHeader } from "@/componentes/PageHeader";
import { PageTabs } from "@/componentes/PageTabs";
import { FormSheet } from "@/componentes/SidePanel";
import { Button } from "@/componentes/ui/button";
import { api, leerErrorApi, type ErrorApi } from "../api/cliente";
import AlertasStockPanel from "./AlertasStock";
import VentaRepuestos from "../componentes/VentaRepuestos";
import type {
  Categoria,
  MovimientoKardex,
  Producto,
  Usuario,
} from "../tipos";

// MOD-03 Inventario y repuestos: existencias, kardex, entradas y salidas, categorías, alertas y venta de repuestos.

type Vista = "productos" | "categorias" | "alertas" | "ventas";
type Panel = null | "entrada" | "salida";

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

  const limpiarMensajes = () => {
    setExito(null);
    setAviso(null);
    setError(null);
  };
  const cambiarVista = (v: string) => {
    setVista(v as Vista);
    limpiarMensajes();
  };

  const acciones =
    vista === "productos" && panel === null && (esAdmin || puedeSacar) ? (
      <>
        {esAdmin && (
          <Button type="button" onClick={() => abrirPanel("entrada")}>
            Registrar entrada
          </Button>
        )}
        {puedeSacar && (
          <Button
            type="button"
            variant="outline"
            onClick={() => abrirPanel("salida")}
          >
            Registrar salida
          </Button>
        )}
      </>
    ) : vista === "categorias" && esAdmin && !mostrarCategoria ? (
      <Button type="button" onClick={() => abrirCategoria(null)}>
        Nueva categoría
      </Button>
    ) : null;

  const pestanas: Array<{ valor: Vista; etiqueta: string }> = [
    { valor: "productos", etiqueta: "Productos" },
    { valor: "categorias", etiqueta: "Categorías" },
    { valor: "alertas", etiqueta: "Alertas de stock" },
  ];
  if (puedeSacar) pestanas.push({ valor: "ventas", etiqueta: "Venta de repuestos" });

  return (
    <section className="flex flex-col gap-section">
      <PageHeader titulo="Inventario y repuestos" acciones={acciones} />

      {/* Pulsar la pestaña activa también descarta los mensajes. */}
      <div
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('[role="tab"]')) limpiarMensajes();
        }}
      >
        <PageTabs etiqueta="Secciones de inventario" pestanas={pestanas} valor={vista} alCambiar={cambiarVista}>
          <div className="flex flex-col gap-section">
            {exito && <Mensaje tono="exito">{exito}</Mensaje>}
            {aviso && <Mensaje tono="alerta">{aviso}</Mensaje>}

            {vista === "productos" && (
              <ListadoProductos
                productos={productos}
                categorias={categoriasProducto}
                busqueda={busqueda}
                setBusqueda={setBusqueda}
                filtroCategoria={filtroCategoria}
                setFiltroCategoria={setFiltroCategoria}
                buscar={(e) => {
                  e.preventDefault();
                  void cargarProductos(busqueda.trim(), filtroCategoria);
                }}
                limpiar={() => {
                  setBusqueda("");
                  setFiltroCategoria("");
                  void cargarProductos("", "");
                }}
                cargado={cargado}
                errorListado={errorListado}
                esAdmin={esAdmin}
                puedeSacar={puedeSacar}
                panelAbierto={panel !== null}
                verKardex={(p) => void verKardex(p)}
                abrirEntrada={(id) => abrirPanel("entrada", id)}
                abrirSalida={(id) => abrirPanel("salida", id)}
              />
            )}

            {vista === "alertas" && <AlertasStockPanel esAdmin={esAdmin} />}

            {vista === "ventas" && <VentaRepuestos alVender={recargar} />}

            {vista === "categorias" && (
              <ListadoCategorias
                categorias={categorias}
                esAdmin={esAdmin}
                formularioAbierto={mostrarCategoria}
                editar={abrirCategoria}
                crear={() => abrirCategoria(null)}
                eliminar={(c) => {
                  setError(null);
                  setEliminando(c);
                }}
              />
            )}
          </div>
        </PageTabs>
      </div>

      <FormSheet
        abierto={panel === "entrada"}
        titulo="Entrada de producto al almacén"
        alCerrar={cerrarPanel}
        alEnviar={(e) => void registrar(e)}
        etiquetaEnviar="Registrar entrada"
        etiquetaOcupado="Registrando…"
        ocupado={guardando}
      >
        <FormularioEntrada
          entrada={entrada}
          setEntrada={setEntrada}
          categorias={categoriasProducto}
          productos={productos}
          error={error}
        />
      </FormSheet>

      <FormSheet
        abierto={panel === "salida"}
        titulo="Salida de producto del almacén"
        alCerrar={cerrarPanel}
        alEnviar={(e) => void registrar(e)}
        etiquetaEnviar="Registrar salida"
        etiquetaOcupado="Registrando…"
        ocupado={guardando}
      >
        <FormularioSalida
          salida={salida}
          setSalida={setSalida}
          destinatarios={destinatarios}
          elegirDestino={elegirDestino}
          productos={productos}
          error={error}
        />
      </FormSheet>

      <FormSheet
        abierto={mostrarCategoria}
        titulo={editandoCategoria ? `Editar categoría ${editandoCategoria.nombre}` : "Nueva categoría"}
        ancho="md"
        alCerrar={() => {
          setMostrarCategoria(false);
          setError(null);
        }}
        alEnviar={(e) => void guardarCategoria(e)}
        etiquetaEnviar="Guardar"
        ocupado={guardando}
      >
        <FormularioCategoria form={formCategoria} setForm={setFormCategoria} error={error} />
      </FormSheet>

      {kardex && (
        <ModalKardex
          producto={kardex.producto}
          movimientos={kardex.movimientos}
          cerrar={() => setKardex(null)}
        />
      )}

      {/* Confirmación de borrado físico (CU-INV-03) */}
      {eliminando && (
        <ConfirmDialog
          abierto
          destructivo
          titulo="Eliminar categoría"
          descripcion={`¿Eliminar definitivamente la categoría «${eliminando.nombre}»? Esta acción no se puede deshacer.`}
          textoConfirmar="Eliminar definitivamente"
          textoOcupado="Eliminar definitivamente"
          alConfirmar={() => void confirmarEliminacion()}
          alCancelar={() => setEliminando(null)}
        >
          <MensajeError error={error} />
        </ConfirmDialog>
      )}
    </section>
  );
}
