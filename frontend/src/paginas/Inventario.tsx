import { useCallback, useEffect, useState } from "react";
import { api, leerErrorApi, type ErrorApi } from "../api/cliente";
import { HistoryIcon, PackageIcon, PackageMinusIcon, PackagePlusIcon, PencilIcon, SearchIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Alerta } from "@/componentes/Alerta";
import { BotonNuevo } from "@/componentes/BotonNuevo";
import { Buscador } from "@/componentes/Buscador";
import { Campo } from "@/componentes/Campo";
import { DialogoConfirmacion } from "@/componentes/DialogoConfirmacion";
import { DialogoDetalle } from "@/componentes/DialogoDetalle";
import { DialogoFormulario } from "@/componentes/DialogoFormulario";
import { EncabezadoPagina } from "@/componentes/EncabezadoPagina";
import { EtiquetaEstado, type Tono } from "@/componentes/EtiquetaEstado";
import { MenuAcciones, type Accion } from "@/componentes/MenuAcciones";
import { TablaDatos } from "@/componentes/TablaDatos";
import { Button } from "@/componentes/ui/button";
import { Input } from "@/componentes/ui/input";
import { Label } from "@/componentes/ui/label";
import { NativeSelect } from "@/componentes/ui/native-select";
import { Switch } from "@/componentes/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/componentes/ui/tabs";
import { TableCell, TableRow } from "@/componentes/ui/table";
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
// Nombres del requisito (LBL-33), iguales a los de la pestaña de alertas.
const SEMAFORO: Record<NivelSemaforo, string> = {
  VERDE: "Verde",
  AMBAR: "Ámbar",
  ROJO: "Rojo",
  SIN_CONFIGURAR: "Sin configurar",
};
// Tonos de DESIGN.md §8: semáforo de stock.
const TONO_SEMAFORO: Record<NivelSemaforo, Tono> = {
  VERDE: "verde",
  AMBAR: "amarillo",
  ROJO: "rojo",
  SIN_CONFIGURAR: "gris",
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

// Error general del formulario: se omite si ya aparece junto a uno de sus campos.
const errorGeneral = (error: ErrorApi | null, campos: readonly string[] = []) =>
  !error || (error.campo && campos.includes(error.campo)) ? null : error.mensaje;

export default function Inventario({ usuario }: { usuario?: Usuario }) {
  const esAdmin = usuario?.rol === "GERENTE";
  const puedeSacar = esAdmin || usuario?.rol === "VENDEDOR";

  const [vista, setVista] = useState<Vista>("productos");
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

  const abrirPanel = (p: Panel, productoId?: number, esNuevo = false) => {
    setAviso(null);
    setError(null);
    setEntrada({
      ...ENTRADA_VACIA,
      esNuevo,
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
  const registrar = async () => {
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
      toast.success(r.data.mensaje);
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
          ? avisos.map((a) => a.mensaje).join(" ")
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

  const guardarCategoria = async () => {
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
      toast.success(r.data.mensaje);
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
    setGuardando(true);
    try {
      const r = await api.delete<{ mensaje: string }>(
        `/inventario/categorias/${eliminando.id}`,
      );
      setEliminando(null);
      toast.success(r.data.mensaje);
      await recargar();
    } catch (err) {
      setError(leerErrorApi(err));
    } finally {
      setGuardando(false);
    }
  };

  const categoriasProducto = categorias.filter((c) => conSub(c.tipo));
  const productoSalida = productos.find(
    (p) => String(p.id) === salida.productoId,
  );

  // El mensaje del backend se muestra bajo el campo al que pertenece.
  const msg = (campo: string) => (error?.campo === campo ? error.mensaje : undefined);
  const cambiarVista = (v: string) => {
    setVista(v as Vista);
    setAviso(null);
    setError(null);
  };
  const rejilla = "grid gap-4 sm:grid-cols-2";

  // Acciones del menú "…" de un producto según el rol.
  const accionesProducto = (p: Producto): Accion[] => [
    { etiqueta: "Ver kardex", icono: HistoryIcon, alSeleccionar: () => void verKardex(p) },
    ...(esAdmin ? [{ etiqueta: "Registrar entrada", icono: PackagePlusIcon, alSeleccionar: () => abrirPanel("entrada", p.id) }] : []),
    ...(puedeSacar
      ? [{ etiqueta: "Registrar salida", icono: PackageMinusIcon, deshabilitada: p.stockActual === 0, alSeleccionar: () => abrirPanel("salida", p.id) }]
      : []),
  ];

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={PackageIcon}
        titulo="Inventario"
        descripcion="Existencias, categorías, alertas de stock y venta de repuestos."
        acciones={
          <>
            {vista === "productos" && puedeSacar && (
              <Button variant="secondary" onClick={() => abrirPanel("salida")}>
                <PackageMinusIcon data-icon="inline-start" />
                Registrar salida
              </Button>
            )}
            {vista === "productos" && esAdmin && <BotonNuevo entidad="producto" onClick={() => abrirPanel("entrada", undefined, true)} />}
            {vista === "categorias" && esAdmin && <BotonNuevo entidad="categoría" femenino onClick={() => abrirCategoria(null)} />}
          </>
        }
      />

      <Tabs value={vista} onValueChange={cambiarVista}>
        <TabsList>
          <TabsTrigger value="productos">Productos</TabsTrigger>
          <TabsTrigger value="categorias">Categorías</TabsTrigger>
          <TabsTrigger value="alertas">Alertas de stock</TabsTrigger>
          {puedeSacar && <TabsTrigger value="ventas">Venta de repuestos</TabsTrigger>}
        </TabsList>

        {aviso && (
          <div className="flex flex-col gap-2 pt-4">
            <Alerta tono="aviso">{aviso}</Alerta>
          </div>
        )}

        <TabsContent value="productos" className="flex flex-col gap-4">
          <h2 className="text-base font-semibold">Existencias</h2>
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void cargarProductos(busqueda.trim(), filtroCategoria);
            }}
          >
            <Buscador
              etiqueta="Buscar producto"
              placeholder="Nombre, código o código de barras"
              valor={busqueda}
              alCambiar={setBusqueda}
              className="max-w-80"
            />
            <NativeSelect
              className="w-full sm:w-56"
              aria-label="Categoría"
              value={filtroCategoria}
              onChange={(e) => setFiltroCategoria(e.target.value)}
            >
              <option value="">Todas las categorías</option>
              {categoriasProducto.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </NativeSelect>
            <Button type="submit">
              <SearchIcon data-icon="inline-start" />
              Buscar
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setBusqueda("");
                setFiltroCategoria("");
                void cargarProductos("", "");
              }}
            >
              Limpiar
            </Button>
          </form>
          {errorListado && <Alerta tono="error">{errorListado}</Alerta>}
          <TablaDatos
            columnas={[
              "Código",
              "Producto",
              "Categoría",
              { contenido: "Stock", className: "text-right" },
              { contenido: "Mínimo", className: "text-right" },
              { contenido: "Precio", className: "text-right" },
              "Semáforo",
              "Cód. barras",
              { contenido: <span className="sr-only">Acciones</span>, className: "w-12" },
            ]}
            filas={productos.length}
            cargando={!cargado}
            vacio={{
              titulo:
                busqueda || filtroCategoria
                  ? "No se encontraron productos que coincidan con la búsqueda."
                  : "No hay productos registrados en el inventario.",
              icono: PackageIcon,
            }}
          >
            {productos.map((p) => (
              <TableRow key={p.id}>
                <TableCell>{p.codigo}</TableCell>
                <TableCell className="whitespace-normal">
                  <span className="block font-medium">{p.nombre}</span>
                  <span className="text-xs text-muted-foreground">
                    {p.tipoProducto === "ACCESORIO" ? "Accesorio" : "Repuesto"}
                  </span>
                </TableCell>
                <TableCell>{p.categoria}</TableCell>
                <TableCell className="text-right tabular-nums">
                  <strong>{p.stockActual}</strong>
                </TableCell>
                <TableCell className="text-right tabular-nums">{p.stockMinimo ?? "—"}</TableCell>
                <TableCell className="text-right tabular-nums">S/ {p.precioVenta.toFixed(2)}</TableCell>
                <TableCell>
                  <EtiquetaEstado tono={TONO_SEMAFORO[p.semaforo]} punto>
                    {SEMAFORO[p.semaforo]}
                  </EtiquetaEstado>
                </TableCell>
                <TableCell>{p.codigoBarras ?? "—"}</TableCell>
                <TableCell>
                  <div className="flex justify-end">
                    <MenuAcciones etiqueta={`Acciones de ${p.nombre}`} acciones={accionesProducto(p)} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TablaDatos>
        </TabsContent>

        <TabsContent value="alertas">
          <AlertasStockPanel esAdmin={esAdmin} />
        </TabsContent>

        {puedeSacar && (
          <TabsContent value="ventas">
            <VentaRepuestos alVender={recargar} />
          </TabsContent>
        )}

        <TabsContent value="categorias" className="flex flex-col gap-4">
          <h2 className="text-base font-semibold">Categorías de productos y servicios</h2>
          <TablaDatos
            columnas={[
              "Nombre",
              "Tipo",
              "Subcategoría",
              "Descripción",
              { contenido: "Productos", className: "text-right" },
              ...(esAdmin ? [{ contenido: <span className="sr-only">Acciones</span>, className: "w-12" }] : []),
            ]}
            filas={categorias.length}
            vacio={{ titulo: "No hay categorías registradas." }}
          >
            {categorias.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="font-medium">{c.nombre}</TableCell>
                <TableCell>{TIPOS[c.tipo]}</TableCell>
                <TableCell>
                  {c.subcategoria === "REPUESTO" ? "Repuesto" : c.subcategoria === "ACCESORIO" ? "Accesorio" : "—"}
                </TableCell>
                <TableCell className="whitespace-normal">{c.descripcion ?? "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{c.productos}</TableCell>
                {esAdmin && (
                  <TableCell>
                    <div className="flex justify-end">
                      <MenuAcciones
                        etiqueta={`Acciones de ${c.nombre}`}
                        acciones={[
                          { etiqueta: "Editar", icono: PencilIcon, alSeleccionar: () => abrirCategoria(c) },
                          {
                            etiqueta: "Eliminar",
                            icono: Trash2Icon,
                            destructiva: true,
                            alSeleccionar: () => {
                              setError(null);
                              setEliminando(c);
                            },
                          },
                        ]}
                      />
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TablaDatos>
        </TabsContent>
      </Tabs>

      {panel === "entrada" && (
        <DialogoFormulario
          titulo="Entrada de producto al almacén"
          icono={PackagePlusIcon}
          ancho="amplio"
          etiquetaEnviar="Registrar entrada"
          etiquetaEnviando="Registrando…"
          enviando={guardando}
          error={errorGeneral(error, ["productoId", "nombre", "categoriaId", "codigoBarras", "stockMinimo", "precioVenta", "descripcion", "cantidad", "observacion"])}
          alEnviar={() => void registrar()}
          alCerrar={cerrarPanel}
        >
          <div className="flex items-center gap-2">
            <Switch id="entrada-nuevo" checked={entrada.esNuevo} onCheckedChange={(v) => setEntrada({ ...entrada, esNuevo: v })} />
            <Label htmlFor="entrada-nuevo">Es producto nuevo</Label>
          </div>
          <div className={rejilla}>
            {!entrada.esNuevo ? (
              <Campo id="entrada-producto" etiqueta="Producto" error={msg("productoId")}>
                <NativeSelect value={entrada.productoId} onChange={(e) => setEntrada({ ...entrada, productoId: e.target.value })}>
                  <option value="">Seleccione…</option>
                  {productos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.codigo} · {p.nombre} (stock {p.stockActual})
                    </option>
                  ))}
                </NativeSelect>
              </Campo>
            ) : (
              <>
                <Campo id="entrada-nombre" etiqueta="Nombre" error={msg("nombre")}>
                  <Input maxLength={120} value={entrada.nombre} onChange={(e) => setEntrada({ ...entrada, nombre: e.target.value })} />
                </Campo>
                <Campo id="entrada-categoria" etiqueta="Categoría" error={msg("categoriaId")}>
                  <NativeSelect value={entrada.categoriaId} onChange={(e) => setEntrada({ ...entrada, categoriaId: e.target.value })}>
                    <option value="">Seleccione…</option>
                    {categoriasProducto.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre} ({c.subcategoria === "ACCESORIO" ? "Accesorio" : "Repuesto"})
                      </option>
                    ))}
                  </NativeSelect>
                </Campo>
                <Campo id="entrada-barras" etiqueta="Código de barras / QR (opcional)" error={msg("codigoBarras")}>
                  <Input placeholder="Escanee o digite" value={entrada.codigoBarras} onChange={(e) => setEntrada({ ...entrada, codigoBarras: e.target.value })} />
                </Campo>
                <Campo id="entrada-minimo" etiqueta="Stock mínimo (opcional)" error={msg("stockMinimo")}>
                  <Input inputMode="numeric" value={entrada.stockMinimo} onChange={(e) => setEntrada({ ...entrada, stockMinimo: e.target.value })} />
                </Campo>
                <Campo id="entrada-precio" etiqueta="Precio de venta S/ (opcional)" error={msg("precioVenta")}>
                  <Input inputMode="decimal" placeholder="0.00" value={entrada.precioVenta} onChange={(e) => setEntrada({ ...entrada, precioVenta: e.target.value })} />
                </Campo>
                <Campo id="entrada-descripcion" etiqueta="Descripción (opcional)" error={msg("descripcion")}>
                  <Input maxLength={300} value={entrada.descripcion} onChange={(e) => setEntrada({ ...entrada, descripcion: e.target.value })} />
                </Campo>
              </>
            )}
            <Campo id="entrada-cantidad" etiqueta={entrada.esNuevo ? "Cantidad inicial" : "Cantidad ingresada"} error={msg("cantidad")}>
              <Input inputMode="numeric" value={entrada.cantidad} onChange={(e) => setEntrada({ ...entrada, cantidad: e.target.value })} />
            </Campo>
            <Campo id="entrada-referencia" etiqueta="Referencia (proveedor, guía)" error={msg("observacion")}>
              <Input maxLength={200} value={entrada.observacion} onChange={(e) => setEntrada({ ...entrada, observacion: e.target.value })} />
            </Campo>
          </div>
        </DialogoFormulario>
      )}

      {panel === "salida" && (
        <DialogoFormulario
          titulo="Salida de producto del almacén"
          icono={PackageMinusIcon}
          ancho="amplio"
          etiquetaEnviar="Registrar salida"
          etiquetaEnviando="Registrando…"
          enviando={guardando}
          error={errorGeneral(error, ["productoId", "destinoTipo", "destinoId", "cantidad"])}
          alEnviar={() => void registrar()}
          alCerrar={cerrarPanel}
        >
          <div className={rejilla}>
            <Campo id="salida-producto" etiqueta="Producto" error={msg("productoId")}>
              <NativeSelect value={salida.productoId} onChange={(e) => setSalida({ ...salida, productoId: e.target.value })}>
                <option value="">Seleccione…</option>
                {productos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.codigo} · {p.nombre}
                  </option>
                ))}
              </NativeSelect>
            </Campo>
            <Campo id="salida-stock" etiqueta="Stock disponible">
              <Input disabled value={productoSalida ? `${productoSalida.stockActual} unidades` : "—"} />
            </Campo>
            <Campo id="salida-destino" etiqueta="Destino" error={msg("destinoTipo")}>
              <NativeSelect value={salida.destinoTipo} onChange={(e) => void elegirDestino(e.target.value)}>
                <option value="">Seleccione…</option>
                <option value="MECANICO">Mecánico (taller)</option>
                <option value="CLIENTE">Cliente (mostrador)</option>
              </NativeSelect>
            </Campo>
            <Campo id="salida-destinatario" etiqueta="Destinatario" error={msg("destinoId")}>
              <NativeSelect value={salida.destinoId} disabled={!salida.destinoTipo} onChange={(e) => setSalida({ ...salida, destinoId: e.target.value })}>
                <option value="">Seleccione…</option>
                {destinatarios.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nombre}
                  </option>
                ))}
              </NativeSelect>
            </Campo>
            <Campo id="salida-cantidad" etiqueta="Cantidad a retirar" error={msg("cantidad")}>
              <Input inputMode="numeric" value={salida.cantidad} onChange={(e) => setSalida({ ...salida, cantidad: e.target.value })} />
            </Campo>
            <Campo id="salida-observacion" etiqueta="Observación (opcional)">
              <Input maxLength={200} value={salida.observacion} onChange={(e) => setSalida({ ...salida, observacion: e.target.value })} />
            </Campo>
          </div>
        </DialogoFormulario>
      )}

      {mostrarCategoria && (
        <DialogoFormulario
          titulo={editandoCategoria ? `Editar categoría ${editandoCategoria.nombre}` : "Nueva categoría"}
          icono={editandoCategoria ? PencilIcon : PackageIcon}
          enviando={guardando}
          error={errorGeneral(error, ["nombre", "tipo", "subcategoria"])}
          alEnviar={() => void guardarCategoria()}
          alCerrar={() => {
            setMostrarCategoria(false);
            setError(null);
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo id="categoria-nombre" etiqueta="Nombre" error={msg("nombre")}>
              <Input maxLength={80} value={formCategoria.nombre} onChange={(e) => setFormCategoria({ ...formCategoria, nombre: e.target.value })} />
            </Campo>
            <Campo id="categoria-tipo" etiqueta="Tipo" error={msg("tipo")}>
              <NativeSelect
                value={formCategoria.tipo}
                onChange={(e) =>
                  // Al pasar a Motos o Servicios se limpia la subcategoría.
                  setFormCategoria({
                    ...formCategoria,
                    tipo: e.target.value,
                    subcategoria: conSub(e.target.value) ? formCategoria.subcategoria : "",
                  })
                }
              >
                <option value="">Seleccione…</option>
                {Object.entries(TIPOS).map(([v, t]) => (
                  <option key={v} value={v}>
                    {t}
                  </option>
                ))}
              </NativeSelect>
            </Campo>
            {conSub(formCategoria.tipo) && (
              <Campo id="categoria-subcategoria" etiqueta="Subcategoría" error={msg("subcategoria")}>
                <NativeSelect value={formCategoria.subcategoria} onChange={(e) => setFormCategoria({ ...formCategoria, subcategoria: e.target.value })}>
                  <option value="">Seleccione…</option>
                  <option value="REPUESTO">Repuesto</option>
                  <option value="ACCESORIO">Accesorio</option>
                </NativeSelect>
              </Campo>
            )}
            <Campo id="categoria-descripcion" etiqueta="Descripción (opcional)">
              <Input maxLength={300} value={formCategoria.descripcion} onChange={(e) => setFormCategoria({ ...formCategoria, descripcion: e.target.value })} />
            </Campo>
          </div>
        </DialogoFormulario>
      )}

      {kardex && (
        <DialogoDetalle
          icono={HistoryIcon}
          titulo={`Kardex de ${kardex.producto.nombre}`}
          subtitulo="Entradas y salidas del producto, con el saldo después de cada movimiento."
          estado={
            <EtiquetaEstado tono={TONO_SEMAFORO[kardex.producto.semaforo]} punto>
              Stock {kardex.producto.stockActual} · {SEMAFORO[kardex.producto.semaforo]}
            </EtiquetaEstado>
          }
          secciones={[
            {
              campos: [
                { etiqueta: "Código", valor: kardex.producto.codigo },
                { etiqueta: "Categoría", valor: kardex.producto.categoria },
              ],
            },
          ]}
          ancho="extra"
          alCerrar={() => setKardex(null)}
        >
          {kardex.movimientos.length === 0 ? (
            <Alerta tono="info">El producto no registra movimientos.</Alerta>
          ) : (
            <TablaDatos
              columnas={[
                "Fecha",
                "Movimiento",
                { contenido: "Cantidad", className: "text-right" },
                { contenido: "Saldo", className: "text-right" },
                "Destino / referencia",
                "Responsable",
              ]}
              filas={kardex.movimientos.length}
            >
              {kardex.movimientos.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>{fechaHora(m.fecha)}</TableCell>
                  <TableCell>
                    <EtiquetaEstado tono={m.tipo === "ENTRADA" ? "verde" : "azul"}>{m.tipo === "ENTRADA" ? "Entrada" : "Salida"}</EtiquetaEstado>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{m.tipo === "ENTRADA" ? `+${m.cantidad}` : `−${m.cantidad}`}</TableCell>
                  <TableCell className="text-right tabular-nums">{m.stockResultante}</TableCell>
                  <TableCell className="whitespace-normal">
                    {m.ordenServicio
                      ? m.tipo === "ENTRADA"
                        ? `Devolución de la orden ${m.ordenServicio}`
                        : `Orden de servicio ${m.ordenServicio}`
                      : m.destino
                        ? `${m.destinoTipo === "MECANICO" ? "Mecánico" : "Cliente"}: ${m.destino}`
                        : (m.observacion ?? "—")}
                    {m.destino && m.observacion && <span className="text-muted-foreground"> · {m.observacion}</span>}
                  </TableCell>
                  <TableCell>{m.usuario}</TableCell>
                </TableRow>
              ))}
            </TablaDatos>
          )}
        </DialogoDetalle>
      )}

      {eliminando && (
        <DialogoConfirmacion
          titulo="Eliminar categoría"
          descripcion={`¿Eliminar definitivamente la categoría «${eliminando.nombre}»? Esta acción no se puede deshacer.`}
          etiquetaConfirmar="Eliminar definitivamente"
          procesando={guardando}
          error={errorGeneral(error)}
          alConfirmar={() => void confirmarEliminacion()}
          alCerrar={() => setEliminando(null)}
        />
      )}
    </section>
  );
}
