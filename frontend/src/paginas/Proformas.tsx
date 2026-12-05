import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Campo, REJILLA } from '@/componentes/Campo';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { Modal } from '@/componentes/Modal';
import { PageHeader } from '@/componentes/PageHeader';
import { Acciones, SUPERFICIE, TituloSeccion } from '@/componentes/Panel';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/componentes/ui/tabs';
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
    <Mensaje tono="error">
      {error.codigo && <strong>{error.codigo}: </strong>}
      {error.mensaje}
    </Mensaje>
  );
}

const Sutil = ({ children }: { children: ReactNode }) => <span className="font-normal text-muted-foreground">{children}</span>;

const COLUMNAS_PARTIDA = ['Tipo', 'Código', 'Descripción'];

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

  const columnas: Columna<FilaProforma>[] = [
    { id: 'nroProforma', header: 'N.° proforma', accessorFn: (p) => p.nroProforma },
    {
      id: 'orden',
      header: 'Orden',
      accessorFn: (p) => p.nroOrden ?? '',
      cell: ({ row: { original: p } }) => p.nroOrden ?? <span className="text-muted-foreground">Sin orden</span>,
    },
    { id: 'cliente', header: 'Cliente', accessorFn: (p) => p.cliente },
    { id: 'fecha', header: 'Fecha', accessorFn: (p) => p.fecha, cell: ({ row }) => new Date(row.original.fecha).toLocaleDateString('es-PE') },
    { id: 'total', header: 'Total', accessorFn: (p) => p.total, cell: ({ row }) => soles(row.original.total), meta: { numerica: true } },
    {
      id: 'estado',
      header: 'Estado',
      accessorFn: (p) => ESTADO[p.estado],
      cell: ({ row: { original: p } }) => (
        <>
          <StatusBadge estado={p.estado}>{ESTADO[p.estado]}</StatusBadge>
          {p.facturada && <span className="text-muted-foreground"> · facturada</span>}
        </>
      ),
    },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: p } }) => (
        <div className="flex justify-end gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => void verDetalle(p.id)}>
            Ver
          </Button>
          {p.editable && (
            <Button type="button" variant="ghost" size="sm" onClick={() => void editar(p.id)}>
              Editar
            </Button>
          )}
          {esGerente && p.eliminable && (
            <Button type="button" variant="ghost" size="sm" className="text-destructive-strong" onClick={() => setEliminando(p)}>
              Eliminar
            </Button>
          )}
        </div>
      ),
    },
  ];

  const encabezadoPartidas = (acciones: boolean) => (
    <TableHeader>
      <TableRow>
        {COLUMNAS_PARTIDA.map((c) => (
          <TableHead key={c}>{c}</TableHead>
        ))}
        <TableHead className="text-right">Cantidad</TableHead>
        <TableHead className="text-right">Costo unitario</TableHead>
        <TableHead className="text-right">Subtotal</TableHead>
        {acciones && (
          <TableHead>
            <span className="sr-only">Acciones</span>
          </TableHead>
        )}
      </TableRow>
    </TableHeader>
  );

  /** LBL-10 Costo total presupuestado */
  const pieTotales = (t: { subtotal: number; igv: number; total: number }, extra: number) => (
    <TableFooter>
      {(
        [
          ['Op. gravada', t.subtotal],
          ['IGV (18 %)', t.igv],
          ['Costo total presupuestado', t.total],
        ] as const
      ).map(([etiqueta, valor], i) => (
        <TableRow key={etiqueta} className={i === 2 ? 'font-semibold' : undefined}>
          <TableCell colSpan={5}>{etiqueta}</TableCell>
          <TableCell className="text-right">{soles(valor)}</TableCell>
          {extra > 0 && <TableCell colSpan={extra} />}
        </TableRow>
      ))}
    </TableFooter>
  );

  return (
    <section className="flex flex-col gap-section">
      <PageHeader
        titulo="Proformas"
        acciones={
          !formAbierto && (
            <Button type="button" onClick={() => void nueva()}>
              Nueva proforma
            </Button>
          )
        }
      />

      {aviso && <Mensaje tono="exito">{aviso}</Mensaje>}

      {formAbierto && (
        <section className={SUPERFICIE}>
          <TituloSeccion acciones={editando && <StatusBadge estado={editando.estado}>{ESTADO[editando.estado]}</StatusBadge>}>
            {editando ? `Editar proforma ${editando.nroProforma}` : 'Nueva proforma'}
          </TituloSeccion>

          {/* Origen: SEL-04 orden de servicio (o cliente, CU-VEN-01 paso 3) */}
          {editando ? (
            <p data-slot="texto" className="text-sm">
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
                <Campo
                  className="max-w-xl"
                  etiqueta={<>Orden de servicio <Sutil>(SEL-04)</Sutil></>}
                  ayuda={ordenElegida && `Cliente: ${ordenElegida.cliente}`}
                >
                  <NativeSelect value={ordenId} aria-invalid={error?.campo === 'ordenId'} onChange={(e) => setOrdenId(e.target.value)}>
                    <option value="">{ordenes.length ? 'Seleccione…' : 'No hay órdenes por presupuestar'}</option>
                    {ordenes.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.nroOrden} · {o.cliente} · {o.placa ?? 'sin placa'}
                      </option>
                    ))}
                  </NativeSelect>
                </Campo>
              ) : (
                <div className={REJILLA}>
                  <Campo etiqueta={<>Buscar cliente <Sutil>(DNI, RUC o nombre)</Sutil></>}>
                    <Input
                      value={buscaCliente}
                      onChange={(e) => setBuscaCliente(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), void buscarClientes())}
                    />
                  </Campo>
                  <Campo etiqueta="Cliente">
                    <NativeSelect
                      value={clienteId}
                      aria-invalid={error?.campo === 'clienteId'}
                      onChange={(e) => setClienteId(e.target.value)}
                      onFocus={() => !clientes.length && void buscarClientes()}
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

          <h3 data-slot="titulo-bloque" className="text-base font-semibold">Agregar repuesto</h3>
          <div className={REJILLA}>
            <Campo etiqueta={<>Repuesto <Sutil>(SEL-05)</Sutil></>}>
              <NativeSelect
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
            </Campo>
            <Campo etiqueta={<>Cantidad <Sutil>(INP-09)</Sutil></>}>
              <Input
                inputMode="numeric"
                value={nuevoRepuesto.cantidad}
                onChange={(e) => setNuevoRepuesto({ ...nuevoRepuesto, cantidad: e.target.value })}
              />
            </Campo>
            <Campo etiqueta={<>Costo unitario ajustado <Sutil>(INP-24, opcional)</Sutil></>}>
              <Input
                inputMode="decimal"
                placeholder="Precio de venta"
                value={nuevoRepuesto.costo}
                onChange={(e) => setNuevoRepuesto({ ...nuevoRepuesto, costo: e.target.value })}
              />
            </Campo>
            <div className="flex flex-wrap gap-2 self-end">
              <Button type="button" variant="outline" onClick={agregarRepuesto}>
                Agregar repuesto
              </Button>
              {(editando?.ordenId || (origen === 'orden' && ordenId)) && (
                <Button type="button" variant="ghost" onClick={() => void cargarRepuestosDeOrden()}>
                  Cargar repuestos de la orden
                </Button>
              )}
            </div>
          </div>

          <h3 data-slot="titulo-bloque" className="text-base font-semibold">Agregar servicio</h3>
          <div className={REJILLA}>
            <Campo etiqueta={<>Servicio <Sutil>(SEL-08)</Sutil></>}>
              <Input
                maxLength={200}
                placeholder="Ej.: Mano de obra de mantenimiento"
                value={nuevoServicio.descripcion}
                onChange={(e) => setNuevoServicio({ ...nuevoServicio, descripcion: e.target.value })}
              />
            </Campo>
            <Campo etiqueta={<>Cantidad <Sutil>(INP-09)</Sutil></>}>
              <Input
                inputMode="numeric"
                value={nuevoServicio.cantidad}
                onChange={(e) => setNuevoServicio({ ...nuevoServicio, cantidad: e.target.value })}
              />
            </Campo>
            <Campo etiqueta={<>Costo unitario <Sutil>(INP-24)</Sutil></>}>
              <Input
                inputMode="decimal"
                value={nuevoServicio.costo}
                onChange={(e) => setNuevoServicio({ ...nuevoServicio, costo: e.target.value })}
              />
            </Campo>
            <div className="self-end">
              <Button type="button" variant="outline" onClick={agregarServicio}>
                Agregar servicio
              </Button>
            </div>
          </div>

          {/* TBL-13 Detalle de proforma */}
          <Table>
            {encabezadoPartidas(true)}
            <TableBody>
              {filas.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-muted-foreground">
                    Agregue repuestos o servicios al presupuesto.
                  </TableCell>
                </TableRow>
              ) : (
                filas.map((f, i) => (
                  <TableRow key={`${f.tipo}-${f.productoId ?? f.descripcion}-${i}`} className={filaConError === i ? 'bg-destructive-soft' : undefined}>
                    <TableCell>{f.tipo === 'REPUESTO' ? 'Repuesto' : 'Servicio'}</TableCell>
                    <TableCell>{f.codigo ?? '—'}</TableCell>
                    <TableCell className="whitespace-normal">{f.descripcion}</TableCell>
                    <TableCell className="text-right">
                      <Input
                        className="ml-auto w-20 text-right"
                        inputMode="numeric"
                        aria-label={`Cantidad de ${f.descripcion}`}
                        aria-invalid={filaConError === i}
                        value={f.cantidad}
                        onChange={(e) => cambiarFila(i, 'cantidad', e.target.value)}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Input
                        className="ml-auto w-24 text-right"
                        inputMode="decimal"
                        aria-label={`Costo de ${f.descripcion}`}
                        aria-invalid={filaConError === i}
                        value={f.costo}
                        onChange={(e) => cambiarFila(i, 'costo', e.target.value)}
                      />
                    </TableCell>
                    <TableCell className="text-right">{soles(subtotalFila(f))}</TableCell>
                    <TableCell className="text-right">
                      <Button type="button" variant="ghost" size="sm" onClick={() => setFilas(filas.filter((_, k) => k !== i))}>
                        Quitar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
            {pieTotales(totales, 1)}
          </Table>

          <Campo
            className="max-w-xs"
            etiqueta={<>Estado <Sutil>(SEL-09)</Sutil></>}
            ayuda={
              !editando
                ? 'Toda proforma nueva se registra Pendiente.'
                : estado === 'APROBADA' && editando.nroOrden && `Al aprobarla, la orden ${editando.nroOrden} pasará a Por entregar.`
            }
          >
            <NativeSelect value={estado} disabled={!editando} aria-invalid={error?.campo === 'estado'} onChange={(e) => setEstado(e.target.value as Estado)}>
              {(Object.keys(ESTADO) as Estado[]).map((e) => (
                <option key={e} value={e}>
                  {ESTADO[e]}
                </option>
              ))}
            </NativeSelect>
          </Campo>

          {error && <MensajeError error={error} />}

          <Acciones>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setFormAbierto(false);
                setEditando(null);
              }}
              disabled={guardando}
            >
              Cancelar
            </Button>
            <Button type="button" onClick={() => void guardar()} disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </Button>
          </Acciones>
        </section>
      )}

      {/* INT-084: TBL-14 */}
      <section className="flex flex-col gap-3">
        <TituloSeccion>Proformas registradas</TituloSeccion>
        <form className="flex flex-wrap items-end gap-3" onSubmit={buscar}>
          <Campo etiqueta={<>N.° de proforma u orden <Sutil>(INP-25)</Sutil></>} className="w-full sm:w-72">
            <Input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </Campo>
          <Campo etiqueta="Estado" className="w-full sm:w-48">
            <NativeSelect value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value as '' | Estado)}>
              <option value="">Todos los estados</option>
              {(Object.keys(ESTADO) as Estado[]).map((e) => (
                <option key={e} value={e}>
                  {ESTADO[e]}
                </option>
              ))}
            </NativeSelect>
          </Campo>
          <Button type="submit" variant="outline">
            Buscar
          </Button>
          <Button type="button" variant="ghost" onClick={limpiarFiltros}>
            Limpiar
          </Button>
        </form>
        {errorLista && <MensajeError error={errorLista} />}
        <DataTable
          columnas={columnas}
          datos={proformas}
          idDeFila={(p) => String(p.id)}
          cargando={!cargado}
          vacio={
            busqueda || filtroEstado
              ? 'MSG-14: No se encontraron proformas registradas con los criterios ingresados.'
              : 'No hay proformas registradas.'
          }
        />
      </section>

      {/* INT_084_DETALLE: modal de solo lectura (RN-VEN-03) */}
      {detalle && (
        <Modal
          titulo={
            <span className="flex flex-wrap items-center gap-2">
              Proforma {detalle.nroProforma} <StatusBadge estado={detalle.estado}>{ESTADO[detalle.estado]}</StatusBadge>
            </span>
          }
          descripcion={`${detalle.nroOrden ? `Orden ${detalle.nroOrden} · Placa ${detalle.placa ?? '—'} · ` : ''}${detalle.cliente} · ${new Date(detalle.fecha).toLocaleString('es-PE')}`}
          alCerrar={() => setDetalle(null)}
          amplio
          soloLectura
        >
          <Table>
            {encabezadoPartidas(false)}
            <TableBody>
              {detalle.partidas.map((p, i) => (
                <TableRow key={i}>
                  <TableCell>{p.tipo === 'REPUESTO' ? 'Repuesto' : 'Servicio'}</TableCell>
                  <TableCell>{p.codigo ?? '—'}</TableCell>
                  <TableCell className="whitespace-normal">{p.descripcion}</TableCell>
                  <TableCell className="text-right">{p.cantidad}</TableCell>
                  <TableCell className="text-right">{soles(p.costoUnitario)}</TableCell>
                  <TableCell className="text-right">{soles(p.subtotal)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            {pieTotales(detalle, 0)}
          </Table>
          <Acciones>
            <Button type="button" variant="outline" onClick={() => setDetalle(null)}>
              Cerrar
            </Button>
          </Acciones>
        </Modal>
      )}

      {/* LBL-04: confirmación de eliminación (ILA-0086) */}
      <ConfirmDialog
        abierto={eliminando !== null}
        titulo="Eliminar proforma"
        descripcion={
          eliminando && (
            <>
              ¿Eliminar la proforma <strong>{eliminando.nroProforma}</strong> ({eliminando.cliente}, {soles(eliminando.total)}) y
              todas sus partidas? Esta acción no se puede deshacer.
            </>
          )
        }
        textoConfirmar="Eliminar definitivamente"
        textoOcupado="Eliminando…"
        destructivo
        alConfirmar={() => void confirmarEliminacion()}
        alCancelar={() => setEliminando(null)}
      />
    </section>
  );
}
