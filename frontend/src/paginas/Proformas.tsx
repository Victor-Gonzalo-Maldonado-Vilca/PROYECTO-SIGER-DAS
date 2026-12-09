import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EyeIcon, FileTextIcon, PencilIcon, PlusIcon, SearchIcon, Trash2Icon, XIcon } from 'lucide-react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import type { Usuario } from '../tipos';
import { Alerta } from '@/componentes/Alerta';
import { Dialogo } from '@/componentes/Dialogo';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { EtiquetaEstado, type Tono } from '@/componentes/EtiquetaEstado';
import { MenuAcciones, type Accion } from '@/componentes/MenuAcciones';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { Label } from '@/componentes/ui/label';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Spinner } from '@/componentes/ui/spinner';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/componentes/ui/tabs';
import { cn } from '@/lib/utils';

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

// Proforma vigente (pendiente) azul, aprobada verde y rechazada roja; DESIGN.md §8 no cubre aprobada ni rechazada.
const TONO_ESTADO: Record<Estado, Tono> = { PENDIENTE: 'azul', APROBADA: 'verde', RECHAZADA: 'rojo' };

function MensajeError({ error }: { error: ErrorApi }) {
  return (
    <Alerta tono="error">
      {error.codigo && <strong>{error.codigo}: </strong>}
      {error.mensaje}
    </Alerta>
  );
}

// Etiqueta con código del catálogo, control y ayuda; el control recibe su id desde la pantalla.
function CampoLocal({ id, etiqueta, codigo, ayuda, children }: { id: string; etiqueta: string; codigo?: string; ayuda?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>
        {etiqueta} {codigo && <span className="font-normal text-muted-foreground">({codigo})</span>}
      </Label>
      {children}
      {ayuda && <p className="text-xs text-muted-foreground">{ayuda}</p>}
    </div>
  );
}

const Subtitulo = ({ children }: { children: React.ReactNode }) => (
  <h4 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{children}</h4>
);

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

  const accionesDe = (p: FilaProforma): Accion[] => [
    ...(p.editable ? [{ etiqueta: 'Editar', icono: PencilIcon, alSeleccionar: () => void editar(p.id) }] : []),
    ...(esGerente && p.eliminable
      ? [{ etiqueta: 'Eliminar', icono: Trash2Icon, destructiva: true, alSeleccionar: () => setEliminando(p) }]
      : []),
  ];

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={FileTextIcon}
        titulo="Proformas"
        acciones={
          !formAbierto && (
            <Button onClick={() => void nueva()}>
              <PlusIcon /> Nueva proforma
            </Button>
          )
        }
      />

      {aviso && <Alerta tono="exito">{aviso}</Alerta>}

      {formAbierto && (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>{editando ? `Editar proforma ${editando.nroProforma}` : 'Nueva proforma'}</CardTitle>
            {editando && (
              <EtiquetaEstado tono={TONO_ESTADO[editando.estado]} punto>
                {ESTADO[editando.estado]}
              </EtiquetaEstado>
            )}
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {/* Origen: SEL-04 orden de servicio (o cliente, CU-VEN-01 paso 3) */}
            {editando ? (
              <p className="text-sm">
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
                <Tabs value={origen} onValueChange={(v) => setOrigen(v as 'orden' | 'cliente')}>
                  <TabsList>
                    <TabsTrigger value="orden">Para una orden de servicio</TabsTrigger>
                    <TabsTrigger value="cliente">Solo para un cliente</TabsTrigger>
                  </TabsList>
                </Tabs>
                {origen === 'orden' ? (
                  <div className="max-w-xl">
                    <CampoLocal
                      id="proforma-orden"
                      etiqueta="Orden de servicio"
                      codigo="SEL-04"
                      ayuda={ordenElegida ? `Cliente: ${ordenElegida.cliente}` : undefined}
                    >
                      <NativeSelect
                        id="proforma-orden"
                        value={ordenId}
                        onChange={(e) => setOrdenId(e.target.value)}
                        aria-invalid={error?.campo === 'ordenId' || undefined}
                      >
                        <option value="">{ordenes.length ? 'Seleccione…' : 'No hay órdenes por presupuestar'}</option>
                        {ordenes.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.nroOrden} · {o.cliente} · {o.placa ?? 'sin placa'}
                          </option>
                        ))}
                      </NativeSelect>
                    </CampoLocal>
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <CampoLocal id="proforma-busca-cliente" etiqueta="Buscar cliente" codigo="DNI, RUC o nombre">
                      <Input
                        id="proforma-busca-cliente"
                        value={buscaCliente}
                        onChange={(e) => setBuscaCliente(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), void buscarClientes())}
                      />
                    </CampoLocal>
                    <CampoLocal id="proforma-cliente" etiqueta="Cliente">
                      <NativeSelect
                        id="proforma-cliente"
                        value={clienteId}
                        onChange={(e) => setClienteId(e.target.value)}
                        onFocus={() => !clientes.length && void buscarClientes()}
                        aria-invalid={error?.campo === 'clienteId' || undefined}
                      >
                        <option value="">Seleccione…</option>
                        {clientes.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre} {c.documento ? `· ${c.documento}` : ''}
                          </option>
                        ))}
                      </NativeSelect>
                    </CampoLocal>
                  </div>
                )}
              </>
            )}

            <Subtitulo>Agregar repuesto</Subtitulo>
            <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <CampoLocal id="proforma-repuesto" etiqueta="Repuesto" codigo="SEL-05">
                <NativeSelect
                  id="proforma-repuesto"
                  value={nuevoRepuesto.productoId}
                  onChange={(e) => setNuevoRepuesto({ ...nuevoRepuesto, productoId: e.target.value })}
                >
                  <option value="">Seleccione…</option>
                  {repuestos.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nombre} · {r.codigo} · {soles(r.precioVenta)}
                    </option>
                  ))}
                </NativeSelect>
              </CampoLocal>
              <CampoLocal id="proforma-repuesto-cantidad" etiqueta="Cantidad" codigo="INP-09">
                <Input
                  id="proforma-repuesto-cantidad"
                  inputMode="numeric"
                  value={nuevoRepuesto.cantidad}
                  onChange={(e) => setNuevoRepuesto({ ...nuevoRepuesto, cantidad: e.target.value })}
                />
              </CampoLocal>
              <CampoLocal id="proforma-repuesto-costo" etiqueta="Costo unitario ajustado" codigo="INP-24, opcional">
                <Input
                  id="proforma-repuesto-costo"
                  inputMode="decimal"
                  placeholder="Precio de venta"
                  value={nuevoRepuesto.costo}
                  onChange={(e) => setNuevoRepuesto({ ...nuevoRepuesto, costo: e.target.value })}
                />
              </CampoLocal>
              <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-3">
                <Button variant="secondary" onClick={agregarRepuesto}>
                  Agregar repuesto
                </Button>
                {(editando?.ordenId || (origen === 'orden' && ordenId)) && (
                  <Button variant="secondary" onClick={() => void cargarRepuestosDeOrden()}>
                    Cargar repuestos de la orden
                  </Button>
                )}
              </div>
            </div>

            <Subtitulo>Agregar servicio</Subtitulo>
            <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <CampoLocal id="proforma-servicio" etiqueta="Servicio" codigo="SEL-08">
                <Input
                  id="proforma-servicio"
                  maxLength={200}
                  placeholder="Ej.: Mano de obra de mantenimiento"
                  value={nuevoServicio.descripcion}
                  onChange={(e) => setNuevoServicio({ ...nuevoServicio, descripcion: e.target.value })}
                />
              </CampoLocal>
              <CampoLocal id="proforma-servicio-cantidad" etiqueta="Cantidad" codigo="INP-09">
                <Input
                  id="proforma-servicio-cantidad"
                  inputMode="numeric"
                  value={nuevoServicio.cantidad}
                  onChange={(e) => setNuevoServicio({ ...nuevoServicio, cantidad: e.target.value })}
                />
              </CampoLocal>
              <CampoLocal id="proforma-servicio-costo" etiqueta="Costo unitario" codigo="INP-24">
                <Input
                  id="proforma-servicio-costo"
                  inputMode="decimal"
                  value={nuevoServicio.costo}
                  onChange={(e) => setNuevoServicio({ ...nuevoServicio, costo: e.target.value })}
                />
              </CampoLocal>
              <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-3">
                <Button variant="secondary" onClick={agregarServicio}>
                  Agregar servicio
                </Button>
              </div>
            </div>

            {/* TBL-13 Detalle de proforma */}
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Código</TableHead>
                    <TableHead>Descripción</TableHead>
                    <TableHead>Cantidad</TableHead>
                    <TableHead>Costo unitario</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filas.length === 0 ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={7} className="text-muted-foreground">
                        Agregue repuestos o servicios al presupuesto.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filas.map((f, i) => (
                      <TableRow key={`${f.tipo}-${f.productoId ?? f.descripcion}-${i}`} className={cn(filaConError === i && 'bg-tono-rojo')}>
                        <TableCell>{f.tipo === 'REPUESTO' ? 'Repuesto' : 'Servicio'}</TableCell>
                        <TableCell>{f.codigo ?? '—'}</TableCell>
                        <TableCell className="whitespace-normal">{f.descripcion}</TableCell>
                        <TableCell>
                          <Input
                            className="h-8 w-20"
                            inputMode="numeric"
                            aria-label={`Cantidad de ${f.descripcion}`}
                            value={f.cantidad}
                            onChange={(e) => cambiarFila(i, 'cantidad', e.target.value)}
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            className="h-8 w-24"
                            inputMode="decimal"
                            aria-label={`Costo de ${f.descripcion}`}
                            value={f.costo}
                            onChange={(e) => cambiarFila(i, 'costo', e.target.value)}
                          />
                        </TableCell>
                        <TableCell className="text-right">{soles(subtotalFila(f))}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" onClick={() => setFilas(filas.filter((_, k) => k !== i))}>
                            <XIcon /> Quitar
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
                {/* LBL-10 Costo total presupuestado */}
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={5}>Op. gravada</TableCell>
                    <TableCell colSpan={2} className="text-right">
                      {soles(totales.subtotal)}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell colSpan={5}>IGV (18 %)</TableCell>
                    <TableCell colSpan={2} className="text-right">
                      {soles(totales.igv)}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableHead colSpan={5} className="text-sm text-foreground">
                      Costo total presupuestado
                    </TableHead>
                    <TableHead colSpan={2} className="text-right text-sm text-foreground">
                      {soles(totales.total)}
                    </TableHead>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>

            <div className="max-w-xs">
              <CampoLocal
                id="proforma-estado"
                etiqueta="Estado"
                codigo="SEL-09"
                ayuda={
                  !editando
                    ? 'Toda proforma nueva se registra Pendiente.'
                    : estado === 'APROBADA' && editando.nroOrden
                      ? `Al aprobarla, la orden ${editando.nroOrden} pasará a Por entregar.`
                      : undefined
                }
              >
                <NativeSelect
                  id="proforma-estado"
                  value={estado}
                  disabled={!editando}
                  onChange={(e) => setEstado(e.target.value as Estado)}
                  aria-invalid={error?.campo === 'estado' || undefined}
                >
                  {(Object.keys(ESTADO) as Estado[]).map((e) => (
                    <option key={e} value={e}>
                      {ESTADO[e]}
                    </option>
                  ))}
                </NativeSelect>
              </CampoLocal>
            </div>

            {error && <MensajeError error={error} />}

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setFormAbierto(false);
                  setEditando(null);
                }}
                disabled={guardando}
              >
                Cancelar
              </Button>
              <Button onClick={() => void guardar()} disabled={guardando}>
                {guardando && <Spinner />}
                {guardando ? 'Guardando…' : 'Guardar'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* INT-084: TBL-14 */}
      <div className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Proformas registradas</h2>
        <form className="flex flex-wrap items-center gap-2" onSubmit={buscar}>
          <Input
            aria-label="N.° de proforma u orden"
            className="w-72 max-w-full"
            placeholder="N.° de proforma u orden (INP-25)"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          <NativeSelect
            aria-label="Estado de la proforma"
            className="w-48"
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value as '' | Estado)}
          >
            <option value="">Todos los estados</option>
            {(Object.keys(ESTADO) as Estado[]).map((e) => (
              <option key={e} value={e}>
                {ESTADO[e]}
              </option>
            ))}
          </NativeSelect>
          <Button type="submit">
            <SearchIcon /> Buscar
          </Button>
          <Button variant="secondary" onClick={limpiarFiltros}>
            Limpiar
          </Button>
        </form>
        {errorLista && <MensajeError error={errorLista} />}
        <TablaDatos
          columnas={['N.° proforma', 'Orden', 'Cliente', 'Fecha', 'Total', 'Estado', '']}
          filas={proformas.length}
          vacio={{
            titulo:
              !cargado
                ? 'Cargando…'
                : busqueda || filtroEstado
                  ? 'MSG-14: No se encontraron proformas registradas con los criterios ingresados.'
                  : 'No hay proformas registradas.',
            icono: FileTextIcon,
          }}
        >
          {proformas.map((p) => {
            const acciones = accionesDe(p);
            return (
              <TableRow key={p.id}>
                <TableCell>{p.nroProforma}</TableCell>
                <TableCell>{p.nroOrden ?? <span className="text-muted-foreground">Sin orden</span>}</TableCell>
                <TableCell>{p.cliente}</TableCell>
                <TableCell>{new Date(p.fecha).toLocaleDateString('es-PE')}</TableCell>
                <TableCell>{soles(p.total)}</TableCell>
                <TableCell>
                  <EtiquetaEstado tono={TONO_ESTADO[p.estado]} punto>
                    {ESTADO[p.estado]}
                  </EtiquetaEstado>
                  {p.facturada && <span className="text-muted-foreground"> · facturada</span>}
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="secondary" size="sm" onClick={() => void verDetalle(p.id)}>
                      <EyeIcon /> Ver
                    </Button>
                    {acciones.length > 0 && <MenuAcciones etiqueta={`Más acciones de ${p.nroProforma}`} acciones={acciones} />}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TablaDatos>
      </div>

      {/* INT_084_DETALLE: modal de solo lectura (RN-VEN-03) */}
      {detalle && (
        <Dialogo
          ancho="amplio"
          titulo={
            <span className="flex flex-wrap items-center gap-2">
              Proforma {detalle.nroProforma}
              <EtiquetaEstado tono={TONO_ESTADO[detalle.estado]} punto>
                {ESTADO[detalle.estado]}
              </EtiquetaEstado>
            </span>
          }
          descripcion={
            <>
              {detalle.nroOrden ? `Orden ${detalle.nroOrden} · Placa ${detalle.placa ?? '—'} · ` : ''}
              {detalle.cliente} · {new Date(detalle.fecha).toLocaleString('es-PE')}
            </>
          }
          alCerrar={() => setDetalle(null)}
          pie={
            <Button variant="secondary" onClick={() => setDetalle(null)}>
              Cerrar
            </Button>
          }
        >
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead>Cantidad</TableHead>
                  <TableHead>Costo unitario</TableHead>
                  <TableHead className="text-right">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {detalle.partidas.map((p, i) => (
                  <TableRow key={i}>
                    <TableCell>{p.tipo === 'REPUESTO' ? 'Repuesto' : 'Servicio'}</TableCell>
                    <TableCell>{p.codigo ?? '—'}</TableCell>
                    <TableCell className="whitespace-normal">{p.descripcion}</TableCell>
                    <TableCell>{p.cantidad}</TableCell>
                    <TableCell>{soles(p.costoUnitario)}</TableCell>
                    <TableCell className="text-right">{soles(p.subtotal)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={5}>Op. gravada</TableCell>
                  <TableCell className="text-right">{soles(detalle.subtotal)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell colSpan={5}>IGV (18 %)</TableCell>
                  <TableCell className="text-right">{soles(detalle.igv)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableHead colSpan={5} className="text-sm text-foreground">
                    Costo total presupuestado
                  </TableHead>
                  <TableHead className="text-right text-sm text-foreground">{soles(detalle.total)}</TableHead>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </Dialogo>
      )}

      {/* LBL-04: confirmación de eliminación (ILA-0086) */}
      {eliminando && (
        <Dialogo
          titulo="Eliminar proforma"
          alCerrar={() => setEliminando(null)}
          pie={
            <>
              <Button variant="secondary" onClick={() => setEliminando(null)}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={() => void confirmarEliminacion()}>
                Eliminar definitivamente
              </Button>
            </>
          }
        >
          <p className="text-sm">
            ¿Eliminar la proforma <strong>{eliminando.nroProforma}</strong> ({eliminando.cliente}, {soles(eliminando.total)})
            y todas sus partidas? Esta acción no se puede deshacer.
          </p>
        </Dialogo>
      )}
    </section>
  );
}
