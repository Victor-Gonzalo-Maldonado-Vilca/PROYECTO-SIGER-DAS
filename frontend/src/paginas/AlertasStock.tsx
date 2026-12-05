import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Campo, REJILLA } from "@/componentes/Campo";
import { DataTable, type Columna } from "@/componentes/DataTable";
import { MensajeError } from "@/componentes/InventarioComun";
import { Mensaje } from "@/componentes/Mensaje";
import { Acciones, SUPERFICIE, TituloSeccion } from "@/componentes/Panel";
import { StatusBadge } from "@/componentes/StatusBadge";
import { Button } from "@/componentes/ui/button";
import { Input } from "@/componentes/ui/input";
import { NativeSelect } from "@/componentes/ui/native-select";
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

  const columnasEstado: Columna<Producto>[] = [
    {
      id: "producto",
      header: "Producto",
      accessorFn: (p) => `${p.codigo} · ${p.nombre}`,
      meta: { clase: "min-w-60 whitespace-normal" },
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
        <div className="flex justify-end">
          <Button type="button" variant="ghost" size="sm" onClick={() => abrir(p)}>
            Editar
          </Button>
        </div>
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
    { id: "estado", header: "Estado", accessorFn: (a) => ESTADO_ALERTA[a.estado] },
  ];

  return (
    <>
      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {aviso && <Mensaje tono="alerta">{aviso}</Mensaje>}

      <section className="flex flex-col gap-3">
        <TituloSeccion>Estado de stock</TituloSeccion>
        <div className="flex flex-wrap items-end gap-3">
          <Campo etiqueta="Nivel de stock" className="w-full sm:w-44">
            <NativeSelect value={color} onChange={(e) => setColor(e.target.value)}>
              <option value="">Todos</option>
              <option value="VERDE">Verde</option>
              <option value="AMBAR">Ámbar</option>
              <option value="ROJO">Rojo</option>
            </NativeSelect>
          </Campo>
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
          {esAdmin && !editando && (
            <Button type="button" variant="outline" className="sm:ml-auto" onClick={() => abrir(null)}>
              Configurar umbral
            </Button>
          )}
        </div>

        {editando && (
          <form className={SUPERFICIE} onSubmit={guardar} noValidate>
            <div className={REJILLA}>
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
                      {p.codigo} · {p.nombre}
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
            </div>
            <MensajeError error={error} />
            <Acciones className="justify-start">
              <Button type="submit" disabled={guardando}>
                {guardando ? "Guardando…" : "Guardar"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setEditando(false)}>
                Cancelar
              </Button>
            </Acciones>
          </form>
        )}

        {errorListado && <Mensaje tono="error">{errorListado}</Mensaje>}
        <DataTable
          columnas={columnasEstado}
          datos={filas}
          idDeFila={(p) => String(p.id)}
          cargando={!cargado}
          vacio={vacio ?? "No hay productos registrados."}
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
        />
      </section>
    </>
  );
}
