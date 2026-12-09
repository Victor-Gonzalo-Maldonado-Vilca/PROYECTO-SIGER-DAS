import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, leerErrorApi, type ErrorApi } from "../api/cliente";
import { SearchIcon, SettingsIcon } from "lucide-react";
import { Alerta } from "@/componentes/Alerta";
import { Campo } from "@/componentes/Campo";
import { EtiquetaEstado, type Tono } from "@/componentes/EtiquetaEstado";
import { TablaDatos } from "@/componentes/TablaDatos";
import { Button } from "@/componentes/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/componentes/ui/card";
import { Input } from "@/componentes/ui/input";
import { NativeSelect } from "@/componentes/ui/native-select";
import { TableCell, TableRow } from "@/componentes/ui/table";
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
// Tonos de DESIGN.md §8: semáforo y estado de la alerta.
const TONO_SEMAFORO: Record<NivelSemaforo, Tono> = {
  VERDE: "verde",
  AMBAR: "amarillo",
  ROJO: "rojo",
  SIN_CONFIGURAR: "gris",
};
const TONO_ALERTA: Record<AlertaStock["estado"], Tono> = {
  ACTIVA: "rojo",
  RESUELTA: "verde",
  DESACTIVADA: "gris",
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
    <div className="flex flex-col gap-6">
      {exito && <Alerta tono="exito">{exito}</Alerta>}
      {aviso && <Alerta tono="aviso">{aviso}</Alerta>}

      <Card>
        <CardHeader>
          <CardTitle>Estado de stock</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end gap-2">
            <Campo id="alertas-nivel" etiqueta="Nivel de stock" className="w-full sm:w-48">
              <NativeSelect value={color} onChange={(e) => setColor(e.target.value)}>
                <option value="">Todos</option>
                <option value="VERDE">Verde</option>
                <option value="AMBAR">Ámbar</option>
                <option value="ROJO">Rojo</option>
              </NativeSelect>
            </Campo>
            <Button onClick={() => void cargar(color)}>
              <SearchIcon data-icon="inline-start" />
              Buscar
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setColor("");
                void cargar("");
              }}
            >
              Limpiar filtros
            </Button>
            {esAdmin && !editando && (
              <Button variant="secondary" onClick={() => abrir(null)}>
                <SettingsIcon data-icon="inline-start" />
                Configurar umbral
              </Button>
            )}
          </div>

          {editando && (
            <form className="flex flex-col gap-4 rounded-lg border bg-muted/40 p-4" onSubmit={guardar} noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo id="umbral-producto" etiqueta="Producto" error={error?.campo === "productoId" ? error.mensaje : undefined}>
                  <NativeSelect
                    value={form.productoId}
                    disabled={bloqueado}
                    onChange={(e) => setForm({ ...form, productoId: e.target.value })}
                  >
                    <option value="">Seleccione…</option>
                    {filas.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.codigo} · {p.nombre}
                      </option>
                    ))}
                  </NativeSelect>
                </Campo>
                <Campo id="umbral-minimo" etiqueta="Umbral mínimo" error={error?.campo === "umbral" ? error.mensaje : undefined}>
                  <Input
                    inputMode="numeric"
                    value={form.umbral}
                    onChange={(e) => setForm({ ...form, umbral: e.target.value })}
                  />
                </Campo>
              </div>
              {error && !['productoId', 'umbral'].includes(error.campo ?? '') && (
                <Alerta tono="error">
                  {error.codigo && <strong>{error.codigo}: </strong>}
                  {error.mensaje}
                </Alerta>
              )}
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={guardando}>
                  {guardando ? "Guardando…" : "Guardar"}
                </Button>
                <Button type="button" variant="secondary" onClick={() => setEditando(false)}>
                  Cancelar
                </Button>
              </div>
            </form>
          )}

          {errorListado && <Alerta tono="error">{errorListado}</Alerta>}
          <TablaDatos
            columnas={[
              "Producto",
              { contenido: "Stock actual", className: "text-right" },
              { contenido: "Umbral mínimo", className: "text-right" },
              "Semáforo",
              ...(esAdmin ? [{ contenido: <span className="sr-only">Acciones</span>, className: "text-right" }] : []),
            ]}
            filas={filas.length}
            cargando={!cargado}
            vacio={{ titulo: vacio ?? "No hay productos registrados." }}
          >
            {filas.map((p) => (
              <TableRow key={p.id}>
                <TableCell>
                  {p.codigo} · {p.nombre}
                </TableCell>
                <TableCell className="text-right tabular-nums">{p.stockActual}</TableCell>
                <TableCell className="text-right tabular-nums">{p.stockMinimo ?? "—"}</TableCell>
                <TableCell>
                  <EtiquetaEstado tono={TONO_SEMAFORO[p.semaforo]} punto>
                    {SEMAFORO[p.semaforo]}
                  </EtiquetaEstado>
                </TableCell>
                {esAdmin && (
                  <TableCell>
                    <div className="flex justify-end">
                      <Button variant="secondary" size="sm" onClick={() => abrir(p)}>
                        Editar
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TablaDatos>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Alertas de stock mínimo</CardTitle>
        </CardHeader>
        <CardContent>
          <TablaDatos
            columnas={[
              "Producto",
              { contenido: "Stock al alertar", className: "text-right" },
              { contenido: "Umbral", className: "text-right" },
              "Generada",
              "Resuelta",
              "Estado",
            ]}
            filas={alertas.length}
            cargando={!cargado}
            vacio={{ titulo: "Aún no se generó ninguna alerta." }}
          >
            {alertas.map((a) => (
              <TableRow key={a.id}>
                <TableCell>{a.producto}</TableCell>
                <TableCell className="text-right tabular-nums">{a.stock}</TableCell>
                <TableCell className="text-right tabular-nums">{a.umbral}</TableCell>
                <TableCell>{fecha(a.fechaGeneracion)}</TableCell>
                <TableCell>{fecha(a.fechaResolucion)}</TableCell>
                <TableCell>
                  <EtiquetaEstado tono={TONO_ALERTA[a.estado]} punto>
                    {ESTADO_ALERTA[a.estado]}
                  </EtiquetaEstado>
                </TableCell>
              </TableRow>
            ))}
          </TablaDatos>
        </CardContent>
      </Card>
    </div>
  );
}
