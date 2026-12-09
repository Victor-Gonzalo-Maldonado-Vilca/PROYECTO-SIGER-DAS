import { useCallback, useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import { EyeIcon, FileTextIcon, PencilIcon, SearchIcon, Trash2Icon } from 'lucide-react';
import { toast } from 'sonner';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import type { Usuario } from '../tipos';
import { Alerta } from '@/componentes/Alerta';
import { BotonNuevo } from '@/componentes/BotonNuevo';
import { Campo } from '@/componentes/Campo';
import { DialogoConfirmacion } from '@/componentes/DialogoConfirmacion';
import { DialogoDetalle } from '@/componentes/DialogoDetalle';
import { DialogoFormulario } from '@/componentes/DialogoFormulario';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { EtiquetaEstado, type Tono } from '@/componentes/EtiquetaEstado';
import { MenuAcciones, type Accion } from '@/componentes/MenuAcciones';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { TableCell, TableHead, TableRow } from '@/componentes/ui/table';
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
      {error.mensaje}
    </Alerta>
  );
}

// Pie de totales compartido por el detalle y el formulario (LBL-10).
function PieTotales({ span, valorSpan = 1, subtotal, igv, total }: { span: number; valorSpan?: number; subtotal: number; igv: number; total: number }) {
  return (
    <>
      <TableRow>
        <TableCell colSpan={span}>Op. gravada</TableCell>
        <TableCell colSpan={valorSpan} className="text-right">{soles(subtotal)}</TableCell>
      </TableRow>
      <TableRow>
        <TableCell colSpan={span}>IGV (18 %)</TableCell>
        <TableCell colSpan={valorSpan} className="text-right">{soles(igv)}</TableCell>
      </TableRow>
      <TableRow>
        <TableHead colSpan={span} className="text-sm text-foreground">
          Costo total presupuestado
        </TableHead>
        <TableHead colSpan={valorSpan} className="text-right text-sm text-foreground">{soles(total)}</TableHead>
      </TableRow>
    </>
  );
}

// Enter dentro de un campo no debe guardar la proforma entera: solo los botones actúan.
const evitarEnvioConEnter = (e: KeyboardEvent<HTMLElement>) => {
  if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault();
};

export default function Proformas({ usuario }: { usuario?: Usuario }) {
  // ---- INT-084: listado
  const [proformas, setProformas] = useState<FilaProforma[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'' | Estado>('');
  const [cargado, setCargado] = useState(false);
  const [errorLista, setErrorLista] = useState<ErrorApi | null>(null);
  const [detalle, setDetalle] = useState<Detalle | null>(null);
  const [eliminando, setEliminando] = useState<FilaProforma | null>(null);
  const [borrando, setBorrando] = useState(false);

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
      toast.success(r.data.mensaje);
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
    setBorrando(true);
    try {
      const r = await api.delete<{ mensaje: string }>(`/proformas/${eliminando.id}`);
      toast.success(r.data.mensaje);
      void cargar(busqueda.trim(), filtroEstado);
    } catch (err) {
      setErrorLista(leerErrorApi(err));
    } finally {
      setBorrando(false);
      setEliminando(null);
    }
  };

  const totales = desglose(filas);
  const filaConError = error?.campo?.startsWith('item-') ? Number(error.campo.slice(5)) : null;
  const ordenElegida = ordenes.find((o) => String(o.id) === ordenId);

  const accionesDe = (p: FilaProforma): Accion[] => [
    { etiqueta: 'Ver detalle', icono: EyeIcon, alSeleccionar: () => void verDetalle(p.id) },
    ...(p.editable ? [{ etiqueta: 'Editar', icono: PencilIcon, alSeleccionar: () => void editar(p.id) }] : []),
    ...(esGerente && p.eliminable
      ? [{ etiqueta: 'Eliminar', icono: Trash2Icon, destructiva: true, alSeleccionar: () => setEliminando(p) }]
      : []),
  ];

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina icono={FileTextIcon} titulo="Proformas" acciones={<BotonNuevo entidad="proforma" femenino onClick={() => void nueva()} />} />

      {formAbierto && (
        <DialogoFormulario
          titulo={editando ? `Editar proforma ${editando.nroProforma}` : 'Nueva proforma'}
          icono={FileTextIcon}
          ancho="extra"
          enviando={guardando}
          error={error?.mensaje}
          alCerrar={() => {
            setFormAbierto(false);
            setEditando(null);
          }}
          alEnviar={() => void guardar()}
        >
          <div className="flex flex-col gap-4" onKeyDown={evitarEnvioConEnter}>
            {/* Origen: orden de servicio (o cliente, CU-VEN-01 paso 3) */}
            {editando ? (
              <p className="flex flex-wrap items-center gap-2 text-sm">
                {editando.nroOrden ? (
                  <span>
                    Orden <strong>{editando.nroOrden}</strong> (bloqueada) · {editando.cliente} · Placa {editando.placa ?? '—'}
                  </span>
                ) : (
                  <span>
                    Cliente <strong>{editando.cliente}</strong> {editando.documentoCliente && `· ${editando.documentoCliente}`}
                  </span>
                )}
                <EtiquetaEstado tono={TONO_ESTADO[editando.estado]} punto>
                  {ESTADO[editando.estado]}
                </EtiquetaEstado>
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
                  <Campo id="proforma-orden" etiqueta="Orden de servicio" ayuda={ordenElegida ? `Cliente: ${ordenElegida.cliente}` : undefined}>
                    <NativeSelect value={ordenId} onChange={(e) => setOrdenId(e.target.value)} aria-invalid={error?.campo === 'ordenId' || undefined}>
                      <option value="">{ordenes.length ? 'Seleccione…' : 'No hay órdenes por presupuestar'}</option>
                      {ordenes.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.nroOrden} · {o.cliente} · {o.placa ?? 'sin placa'}
                        </option>
                      ))}
                    </NativeSelect>
                  </Campo>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Campo id="proforma-busca-cliente" etiqueta="Buscar cliente" ayuda="DNI, RUC o nombre">
                      <Input
                        value={buscaCliente}
                        onChange={(e) => setBuscaCliente(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && void buscarClientes()}
                      />
                    </Campo>
                    <Campo id="proforma-cliente" etiqueta="Cliente">
                      <NativeSelect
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
                    </Campo>
                  </div>
                )}
              </>
            )}

            <h3 className="text-sm font-medium">Agregar repuesto</h3>
            <div className="grid items-end gap-4 sm:grid-cols-3">
              <Campo id="proforma-repuesto" etiqueta="Repuesto">
                <NativeSelect value={nuevoRepuesto.productoId} onChange={(e) => setNuevoRepuesto({ ...nuevoRepuesto, productoId: e.target.value })}>
                  <option value="">Seleccione…</option>
                  {repuestos.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nombre} · {r.codigo} · {soles(r.precioVenta)}
                    </option>
                  ))}
                </NativeSelect>
              </Campo>
              <Campo id="proforma-repuesto-cantidad" etiqueta="Cantidad">
                <Input inputMode="numeric" value={nuevoRepuesto.cantidad} onChange={(e) => setNuevoRepuesto({ ...nuevoRepuesto, cantidad: e.target.value })} />
              </Campo>
              <Campo id="proforma-repuesto-costo" etiqueta="Costo unitario ajustado (opcional)">
                <Input
                  inputMode="decimal"
                  placeholder="Precio de venta"
                  value={nuevoRepuesto.costo}
                  onChange={(e) => setNuevoRepuesto({ ...nuevoRepuesto, costo: e.target.value })}
                />
              </Campo>
              <div className="flex flex-wrap gap-2 sm:col-span-3">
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

            <h3 className="text-sm font-medium">Agregar servicio</h3>
            <div className="grid items-end gap-4 sm:grid-cols-3">
              <Campo id="proforma-servicio" etiqueta="Servicio">
                <Input
                  maxLength={200}
                  placeholder="Ej.: Mano de obra de mantenimiento"
                  value={nuevoServicio.descripcion}
                  onChange={(e) => setNuevoServicio({ ...nuevoServicio, descripcion: e.target.value })}
                />
              </Campo>
              <Campo id="proforma-servicio-cantidad" etiqueta="Cantidad">
                <Input inputMode="numeric" value={nuevoServicio.cantidad} onChange={(e) => setNuevoServicio({ ...nuevoServicio, cantidad: e.target.value })} />
              </Campo>
              <Campo id="proforma-servicio-costo" etiqueta="Costo unitario">
                <Input inputMode="decimal" value={nuevoServicio.costo} onChange={(e) => setNuevoServicio({ ...nuevoServicio, costo: e.target.value })} />
              </Campo>
              <div className="flex flex-wrap gap-2 sm:col-span-3">
                <Button variant="secondary" onClick={agregarServicio}>
                  Agregar servicio
                </Button>
              </div>
            </div>

            {/* TBL-13 Detalle de proforma */}
            <TablaDatos
              columnas={['Tipo', 'Código', 'Descripción', 'Cantidad', 'Costo unitario', { contenido: 'Subtotal', className: 'text-right' }, '']}
              filas={filas.length}
              vacio={{ titulo: 'Agregue repuestos o servicios al presupuesto.', icono: FileTextIcon }}
              pie={<PieTotales span={5} valorSpan={2} subtotal={totales.subtotal} igv={totales.igv} total={totales.total} />}
            >
              {filas.map((f, i) => (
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
                    <MenuAcciones
                      etiqueta={`Acciones de ${f.descripcion}`}
                      acciones={[{ etiqueta: 'Quitar', icono: Trash2Icon, destructiva: true, alSeleccionar: () => setFilas(filas.filter((_, k) => k !== i)) }]}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TablaDatos>

            <Campo
              id="proforma-estado"
              etiqueta="Estado"
              className="max-w-xs"
              ayuda={
                !editando
                  ? 'Toda proforma nueva se registra Pendiente.'
                  : estado === 'APROBADA' && editando.nroOrden
                    ? `Al aprobarla, la orden ${editando.nroOrden} pasará a Por entregar.`
                    : undefined
              }
            >
              <NativeSelect value={estado} disabled={!editando} onChange={(e) => setEstado(e.target.value as Estado)} aria-invalid={error?.campo === 'estado' || undefined}>
                {(Object.keys(ESTADO) as Estado[]).map((e) => (
                  <option key={e} value={e}>
                    {ESTADO[e]}
                  </option>
                ))}
              </NativeSelect>
            </Campo>
          </div>
        </DialogoFormulario>
      )}

      {/* INT-084: TBL-14 */}
      <div className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Proformas registradas</h2>
        <form className="flex flex-wrap items-center gap-2" onSubmit={buscar}>
          <Input
            aria-label="N.° de proforma u orden"
            className="w-72 max-w-full"
            placeholder="N.° de proforma u orden"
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
            <SearchIcon data-icon="inline-start" /> Buscar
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
                  ? 'No se encontraron proformas registradas con los criterios ingresados.'
                  : 'No hay proformas registradas.',
            icono: FileTextIcon,
          }}
        >
          {proformas.map((p) => (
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
              <TableCell className="text-right">
                <MenuAcciones etiqueta={`Acciones de ${p.nroProforma}`} acciones={accionesDe(p)} />
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>

      {/* INT_084_DETALLE: solo lectura (RN-VEN-03) */}
      {detalle && (
        <DialogoDetalle
          icono={FileTextIcon}
          titulo={`Proforma ${detalle.nroProforma}`}
          subtitulo={new Date(detalle.fecha).toLocaleString('es-PE')}
          estado={
            <EtiquetaEstado tono={TONO_ESTADO[detalle.estado]} punto>
              {ESTADO[detalle.estado]}
            </EtiquetaEstado>
          }
          secciones={[
            {
              campos: [
                { etiqueta: 'Cliente', valor: detalle.cliente },
                { etiqueta: 'Documento', valor: detalle.documentoCliente },
                { etiqueta: 'Orden', valor: detalle.nroOrden },
                { etiqueta: 'Placa', valor: detalle.placa },
              ],
            },
          ]}
          alCerrar={() => setDetalle(null)}
        >
          <TablaDatos
            columnas={['Tipo', 'Código', 'Descripción', 'Cantidad', 'Costo unitario', { contenido: 'Subtotal', className: 'text-right' }]}
            filas={detalle.partidas.length}
            pie={<PieTotales span={5} subtotal={detalle.subtotal} igv={detalle.igv} total={detalle.total} />}
          >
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
          </TablaDatos>
        </DialogoDetalle>
      )}

      {/* ILA-0086: confirmación de eliminación */}
      {eliminando && (
        <DialogoConfirmacion
          titulo="Eliminar proforma"
          descripcion={
            <>
              ¿Eliminar la proforma <strong>{eliminando.nroProforma}</strong> ({eliminando.cliente}, {soles(eliminando.total)}) y todas sus partidas?
              Esta acción no se puede deshacer.
            </>
          }
          etiquetaConfirmar="Eliminar definitivamente"
          procesando={borrando}
          alConfirmar={() => void confirmarEliminacion()}
          alCerrar={() => setEliminando(null)}
        />
      )}
    </section>
  );
}
