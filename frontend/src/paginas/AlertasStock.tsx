import { useCallback, useEffect, useState, type FormEvent } from "react";
import { BellRing, Pencil } from "lucide-react";
import { Campo } from "@/componentes/Campo";
import { Codigo, DosLineas } from "@/componentes/celdas";
import { DataTable, type Columna } from "@/componentes/DataTable";
import { MensajeError } from "@/componentes/InventarioComun";
import { Mensaje } from "@/componentes/Mensaje";
import { TituloSeccion } from "@/componentes/Panel";
import { RowActions } from "@/componentes/RowActions";
import { FormSheet } from "@/componentes/SidePanel";
import { StatusBadge } from "@/componentes/StatusBadge";
import { Button } from "@/componentes/ui/button";
import { Input } from "@/componentes/ui/input";
import { NativeSelect } from "@/componentes/ui/native-select";
import { api, leerErrorApi, type ErrorApi } from "../api/cliente";
import type { AlertaStock, NivelSemaforo, Producto } from "../tipos";

// MOD-03 EDU-0012: umbral de stock (INT-049), semáforo (INT-051) y alertas generadas o resueltas (INT-050 / INT-052).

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

  const columnasEstado: Columna<Producto>[] = [
    {
      id: "producto",
      header: "Producto",
      accessorFn: (p) => `${p.codigo} ${p.nombre}`,
      meta: { clase: "min-w-60" },
      cell: ({ row: { original: p } }) => (
        <DosLineas principal={p.nombre} secundario={<Codigo>{p.codigo}</Codigo>} />
      ),
    },
    {
      id: "stock",
      header: "Stock actual",
      accessorFn: (p) => p.stockActual,
      sortingFn: "basic",
      meta: { numerica: true },
    },
    {
      id: "minimo",
      header: "Umbral mínimo",
      accessorFn: (p) => p.stockMinimo ?? -1,
      sortingFn: "basic",
      meta: { numerica: true },
      cell: ({ row }) => row.original.stockMinimo ?? "—",
    },
    {
      id: "semaforo",
      header: "Semáforo",
      accessorFn: (p) => SEMAFORO[p.semaforo],
      cell: ({ row: { original: p } }) => (
        <StatusBadge estado={p.semaforo}>{SEMAFORO[p.semaforo]}</StatusBadge>
      ),
    },
  ];
  if (esAdmin) {
    columnasEstado.push({
      id: "acciones",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: p } }) => (
        <RowActions
          etiqueta={p.nombre}
          acciones={[{ etiqueta: "Editar umbral", Icono: Pencil, alSeleccionar: () => abrir(p) }]}
        />
      ),
    });
  }

  const columnasAlertas: Columna<AlertaStock>[] = [
    {
      id: "producto",
      header: "Producto",
      accessorFn: (a) => a.producto,
      meta: { clase: "min-w-60 whitespace-normal" },
    },
    {
      id: "stock",
      header: "Stock al alertar",
      accessorFn: (a) => a.stock,
      sortingFn: "basic",
      meta: { numerica: true },
    },
    {
      id: "umbral",
      header: "Umbral",
      accessorFn: (a) => a.umbral,
      sortingFn: "basic",
      meta: { numerica: true },
    },
    {
      id: "generada",
      header: "Generada",
      accessorFn: (a) => a.fechaGeneracion,
      cell: ({ row }) => fecha(row.original.fechaGeneracion),
    },
    {
      id: "resuelta",
      header: "Resuelta",
      accessorFn: (a) => a.fechaResolucion ?? "",
      cell: ({ row }) => fecha(row.original.fechaResolucion),
    },
    {
      id: "estado",
      header: "Estado",
      accessorFn: (a) => ESTADO_ALERTA[a.estado],
      cell: ({ row: { original: a } }) => (
        <StatusBadge estado={a.estado === "RESUELTA" ? "ACTIVO" : a.estado === "ACTIVA" ? "AMBAR" : "NEUTRO"}>
          {ESTADO_ALERTA[a.estado]}
        </StatusBadge>
      ),
    },
  ];

  return (
    <>
      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {aviso && <Mensaje tono="alerta">{aviso}</Mensaje>}

      <FormSheet
        abierto={editando}
        titulo="Configurar umbral de stock"
        ancho="md"
        alCerrar={() => setEditando(false)}
        alEnviar={(e) => void guardar(e)}
        etiquetaEnviar="Guardar"
        ocupado={guardando}
      >
        <Campo etiqueta="Producto">
          <NativeSelect
            value={form.productoId}
            disabled={bloqueado}
            onChange={(e) => setForm({ ...form, productoId: e.target.value })}
            aria-invalid={error?.campo === "productoId"}
          >
            <option value="">Seleccione…</option>
            {filas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.codigo} - {p.nombre}
              </option>
            ))}
          </NativeSelect>
        </Campo>
        <Campo etiqueta="Umbral mínimo">
          <Input
            inputMode="numeric"
            value={form.umbral}
            onChange={(e) => setForm({ ...form, umbral: e.target.value })}
            aria-invalid={error?.campo === "umbral"}
          />
        </Campo>
        <MensajeError error={error} />
      </FormSheet>

      <section className="flex flex-col gap-3">
        <TituloSeccion>Estado de stock</TituloSeccion>
        {errorListado && <Mensaje tono="error">{errorListado}</Mensaje>}
        <DataTable
          columnas={columnasEstado}
          datos={filas}
          idDeFila={(p) => String(p.id)}
          cargando={!cargado}
          vacio={vacio ?? "No hay productos registrados."}
          IconoVacio={BellRing}
          herramientas={
            <div className="flex flex-wrap items-center gap-2">
              <NativeSelect aria-label="Nivel de stock" value={color} onChange={(e) => setColor(e.target.value)}>
                <option value="">Todos</option>
                <option value="VERDE">Verde</option>
                <option value="AMBAR">Ámbar</option>
                <option value="ROJO">Rojo</option>
              </NativeSelect>
              <Button type="button" variant="outline" onClick={() => void cargar(color)}>
                Buscar
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setColor("");
                  void cargar("");
                }}
              >
                Limpiar filtros
              </Button>
              {esAdmin && (
                <Button type="button" variant="outline" onClick={() => abrir(null)}>
                  Configurar umbral
                </Button>
              )}
            </div>
          }
        />
      </section>

      <section className="flex flex-col gap-3">
        <TituloSeccion>Alertas de stock mínimo</TituloSeccion>
        <DataTable
          columnas={columnasAlertas}
          datos={alertas}
          idDeFila={(a) => String(a.id)}
          cargando={!cargado}
          vacio="Aún no se generó ninguna alerta."
          IconoVacio={BellRing}
        />
      </section>
    </>
  );
}
