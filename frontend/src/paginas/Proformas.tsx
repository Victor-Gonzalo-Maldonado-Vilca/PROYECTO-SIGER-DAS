import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Eye, FileText, Pencil, Trash2 } from 'lucide-react';
import { Codigo } from '@/componentes/celdas';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { RowActions } from '@/componentes/RowActions';
import { FormSheet } from '@/componentes/SidePanel';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { DetalleProforma } from '@/componentes/ProformasDetalle';
import { FormularioProforma } from '@/componentes/ProformasFormulario';
import {
  ESTADO, MensajeError, desglose, soles,
  type ClienteOpcion, type Detalle, type Estado, type FilaProforma, type FilaTBL13, type OrdenPresupuestable, type Repuesto,
} from '@/componentes/ProformasComun';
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
          ? { mensaje: 'La orden aún no tiene repuestos registrados (se imputan en Órdenes de servicio, Repuestos).' }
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

  const columnas: Columna<FilaProforma>[] = [
    { id: 'nroProforma', header: 'N.° proforma', accessorFn: (p) => p.nroProforma, cell: ({ row }) => <Codigo>{row.original.nroProforma}</Codigo> },
    {
      id: 'orden',
      header: 'Orden',
      accessorFn: (p) => p.nroOrden ?? '',
      cell: ({ row: { original: p } }) => (p.nroOrden ? <Codigo>{p.nroOrden}</Codigo> : <span className="text-muted-foreground">Sin orden</span>),
    },
    { id: 'cliente', header: 'Cliente', accessorFn: (p) => p.cliente },
    { id: 'fecha', header: 'Fecha', accessorFn: (p) => p.fecha, cell: ({ row }) => new Date(row.original.fecha).toLocaleDateString('es-PE') },
    { id: 'total', header: 'Total', accessorFn: (p) => p.total, cell: ({ row }) => soles(row.original.total), meta: { numerica: true } },
    {
      id: 'estado',
      header: 'Estado',
      accessorFn: (p) => ESTADO[p.estado],
      cell: ({ row: { original: p } }) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge estado={p.estado}>{ESTADO[p.estado]}</StatusBadge>
          {p.facturada && <StatusBadge estado="FACTURADA">Facturada</StatusBadge>}
        </div>
      ),
    },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: p } }) => (
        <RowActions
          etiqueta={p.nroProforma}
          acciones={[
            { etiqueta: 'Ver detalle', Icono: Eye, alSeleccionar: () => void verDetalle(p.id) },
            ...(p.editable ? [{ etiqueta: 'Editar', Icono: Pencil, alSeleccionar: () => void editar(p.id) }] : []),
            ...(esGerente && p.eliminable ? [{ etiqueta: 'Eliminar', Icono: Trash2, destructiva: true, alSeleccionar: () => setEliminando(p) }] : []),
          ]}
        />
      ),
    },
  ];

  const cerrarFormulario = () => {
    setFormAbierto(false);
    setEditando(null);
  };

  return (
    <section className="flex flex-col gap-section">
      <PageHeader
        titulo="Proformas"
        acciones={
          <Button type="button" onClick={() => void nueva()}>
            Nueva proforma
          </Button>
        }
      />

      {aviso && <Mensaje tono="exito">{aviso}</Mensaje>}
      {errorLista && <MensajeError error={errorLista} />}

      {/* INT-084: TBL-14 */}
      <DataTable
        columnas={columnas}
        datos={proformas}
        idDeFila={(p) => String(p.id)}
        cargando={!cargado}
        alAbrirFila={(p) => void verDetalle(p.id)}
        IconoVacio={FileText}
        accionVacia={
          busqueda || filtroEstado ? undefined : (
            <Button type="button" variant="outline" size="sm" onClick={() => void nueva()}>
              Nueva proforma
            </Button>
          )
        }
        herramientas={
          <form className="flex flex-wrap items-center gap-2" onSubmit={buscar}>
            <Input className="w-56" aria-label="N.° de proforma u orden" placeholder="N.° de proforma u orden" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            <NativeSelect className="w-44" aria-label="Estado" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value as '' | Estado)}>
              <option value="">Todos los estados</option>
              {(Object.keys(ESTADO) as Estado[]).map((e) => (
                <option key={e} value={e}>
                  {ESTADO[e]}
                </option>
              ))}
            </NativeSelect>
            <Button type="submit" variant="outline">
              Buscar
            </Button>
            <Button type="button" variant="ghost" onClick={limpiarFiltros}>
              Limpiar
            </Button>
          </form>
        }
        vacio={
          busqueda || filtroEstado
            ? 'No se encontraron proformas registradas con los criterios ingresados.' // MSG-14
            : 'No hay proformas registradas.'
        }
      />

      <FormSheet
        abierto={formAbierto}
        ancho="xl"
        titulo={editando ? `Editar proforma ${editando.nroProforma}` : 'Nueva proforma'}
        descripcion={editando && <StatusBadge estado={editando.estado}>{ESTADO[editando.estado]}</StatusBadge>}
        alCerrar={cerrarFormulario}
        alEnviar={() => void guardar()}
        etiquetaEnviar="Guardar proforma"
        ocupado={guardando}
      >
        <FormularioProforma
          editando={editando}
          origen={origen}
          setOrigen={setOrigen}
          ordenes={ordenes}
          ordenId={ordenId}
          setOrdenId={setOrdenId}
          clientes={clientes}
          buscaCliente={buscaCliente}
          setBuscaCliente={setBuscaCliente}
          clienteId={clienteId}
          setClienteId={setClienteId}
          buscarClientes={() => void buscarClientes()}
          repuestos={repuestos}
          filas={filas}
          setFilas={setFilas}
          cambiarFila={cambiarFila}
          estado={estado}
          setEstado={setEstado}
          nuevoRepuesto={nuevoRepuesto}
          setNuevoRepuesto={setNuevoRepuesto}
          nuevoServicio={nuevoServicio}
          setNuevoServicio={setNuevoServicio}
          agregarRepuesto={agregarRepuesto}
          agregarServicio={agregarServicio}
          cargarRepuestosDeOrden={() => void cargarRepuestosDeOrden()}
          totales={totales}
          error={error}
        />
      </FormSheet>

      {detalle && <DetalleProforma detalle={detalle} alCerrar={() => setDetalle(null)} />}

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
