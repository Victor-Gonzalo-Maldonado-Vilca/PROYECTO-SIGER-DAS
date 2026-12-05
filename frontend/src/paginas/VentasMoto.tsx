import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { Campo, REJILLA } from '@/componentes/Campo';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { Acciones, SUPERFICIE, TituloSeccion } from '@/componentes/Panel';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Button } from '@/componentes/ui/button';
import { Checkbox } from '@/componentes/ui/checkbox';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Tabs, TabsList, TabsTrigger } from '@/componentes/ui/tabs';
import { AsociarCliente } from '../componentes/AsociarCliente';
import { ComprobanteVentaMoto } from '../componentes/ComprobanteVentaMoto';
import { ModalDetalleVenta, ModalEliminarVenta } from '../componentes/ModalesVentaMoto';
import type { EstadoVenta, FilaVentaMoto, Usuario } from '../tipos';

/**
 * INT-012 — Gestión de Venta de Motos (EDU-0004).
 * Formulario de ILA-0012 (INP-30 a INP-35, BTN-01 Guardar, BTN-02 Cancelar)
 * y listado de ventas TBL-12.
 */

const VACIO = { marca: '', modelo: '', anio: '', color: '', numeroMotor: '', numeroChasis: '', precio: '', tipoVehiculo: 'MOTO' };
type Formulario = typeof VACIO;

const CAMPOS: Array<{ campo: keyof Formulario; id: string; etiqueta: string; tipo?: string; ayuda?: string }> = [
  { campo: 'marca', id: 'INP-30', etiqueta: 'Marca' },
  { campo: 'modelo', id: 'INP-31', etiqueta: 'Modelo' },
  { campo: 'anio', id: 'INP-32', etiqueta: 'Año', tipo: 'number' },
  { campo: 'color', id: 'INP-33', etiqueta: 'Color' },
  { campo: 'numeroMotor', id: 'INP-34', etiqueta: 'N.° de motor' },
  { campo: 'numeroChasis', id: 'INP-35', etiqueta: 'N.° de chasis' },
  // Adición al catálogo: ILA-0012 no lo pide, pero la boleta (ILA-0018) necesita el monto.
  { campo: 'precio', id: 'nuevo', etiqueta: 'Precio de venta (S/, IGV incluido)', ayuda: 'Ej.: 5490.00' },
];

const FILTROS_VACIOS = { nroVenta: '', numeroMotor: '', numeroChasis: '', cliente: '' };

const FILTROS: Array<{ campo: keyof typeof FILTROS_VACIOS; etiqueta: string }> = [
  { campo: 'nroVenta', etiqueta: 'N.° de venta' },
  { campo: 'numeroMotor', etiqueta: 'N.° de motor' },
  { campo: 'numeroChasis', etiqueta: 'N.° de chasis' },
  { campo: 'cliente', etiqueta: 'Nombre del cliente' },
];

interface ListadoVentas {
  ventas: FilaVentaMoto[];
  total: number;
  mensaje: { codigo: string; texto: string } | null;
}

const soles = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const ETIQUETA_ESTADO: Record<EstadoVenta, string> = {
  SIN_CLIENTE: 'Sin cliente',
  CON_CLIENTE: 'Con cliente',
  COMPROBANTE_EMITIDO: 'Comprobante emitido',
};

export default function VentasMoto({ usuario }: { usuario?: Usuario }) {
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  // CU-VEN-08: venta en edición (null = registro nuevo). Solo el Gerente puede editar.
  const [editando, setEditando] = useState<FilaVentaMoto | null>(null);
  const puedeEditar = usuario?.rol === 'GERENTE';
  const [form, setForm] = useState<Formulario>(VACIO);
  const [error, setError] = useState<ErrorApi | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const [ventas, setVentas] = useState<FilaVentaMoto[]>([]);
  // ILA-0013: INP-36 N.° de venta, INP-37 motor, INP-38 chasis e INP-01 cliente
  const [filtros, setFiltros] = useState(FILTROS_VACIOS);
  const [mensajeVacio, setMensajeVacio] = useState<string | null>(null);
  const [errorListado, setErrorListado] = useState<string | null>(null);
  // ILA-0013 BTN-27 Ver detalle · ILA-0015 BTN-26 Eliminar · ILA-0016 pestaña de comprobantes
  const [verDetalle, setVerDetalle] = useState<FilaVentaMoto | null>(null);
  const [aEliminar, setAEliminar] = useState<{ id: number; advertencia: string } | null>(null);
  const [vista, setVista] = useState<'ventas' | 'comprobante'>('ventas');
  // ILA-0017: filtro de ventas pendientes de asociación y venta seleccionada (BTN-23)
  const [soloSinCliente, setSoloSinCliente] = useState(false);
  const [asociando, setAsociando] = useState<FilaVentaMoto | null>(null);

  const cargarVentas = useCallback(
    async (f: typeof FILTROS_VACIOS = FILTROS_VACIOS) => {
      try {
        const params: Record<string, string> = {};
        for (const [clave, valor] of Object.entries(f)) if (valor.trim()) params[clave] = valor.trim();
        if (soloSinCliente) params.sinCliente = '1';
        const r = await api.get<ListadoVentas>('/ventas-moto/consulta', { params });
        setVentas(r.data.ventas);
        setMensajeVacio(r.data.mensaje ? `${r.data.mensaje.codigo}: ${r.data.mensaje.texto}` : null);
        setErrorListado(null);
      } catch (err) {
        setErrorListado(leerErrorApi(err).mensaje);
      }
    },
    [soloSinCliente],
  );

  useEffect(() => {
    void cargarVentas(filtros);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cargarVentas]);

  // BTN-16 Limpiar filtro
  const limpiarFiltros = () => {
    setFiltros(FILTROS_VACIOS);
    void cargarVentas(FILTROS_VACIOS);
  };

  // BTN-26 Eliminar: pasos 6 a 8 (MSG-51 o LBL-04)
  const pedirEliminacion = async (v: FilaVentaMoto) => {
    setExito(null);
    setErrorListado(null);
    try {
      const r = await api.get<{ advertencia: string }>(`/ventas-moto/${v.id}/eliminacion`);
      setAEliminar({ id: v.id, advertencia: r.data.advertencia });
    } catch (err) {
      setErrorListado(leerErrorApi(err).mensaje); // MSG-51
    }
  };

  const terminarEliminacion = (mensaje: string) => {
    setAEliminar(null);
    setExito(`MSG-53: ${mensaje}`);
    void cargarVentas(filtros);
  };

  const terminarAsociacion = (mensaje?: string) => {
    setAsociando(null);
    if (mensaje) {
      setExito(mensaje); // MSG-58
      void cargarVentas(filtros); // paso 9: refresca TBL-18
    }
  };

  // BTN-02 Cancelar: descarta los datos sin registrar nada.
  const cancelar = () => {
    setForm(VACIO);
    setError(null);
    setEditando(null);
    setMostrarFormulario(false);
  };

  // CU-VEN-08 BTN-25 Editar: precarga INP-30 a INP-35 y el precio.
  const abrirEdicion = (v: FilaVentaMoto) => {
    setAsociando(null);
    setExito(null);
    setError(null);
    setEditando(v);
    setForm({
      marca: v.marca,
      modelo: v.modelo,
      anio: String(v.anio),
      color: v.color,
      numeroMotor: v.numeroMotor,
      numeroChasis: v.numeroChasis,
      precio: v.precio == null ? '' : v.precio.toFixed(2),
      tipoVehiculo: v.tipoVehiculo,
    });
    setMostrarFormulario(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // BTN-01 Guardar (registro) / BTN-40 Guardar cambios (edición)
  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setExito(null);
    setGuardando(true);
    const datos = { ...form, anio: form.anio === '' ? '' : Number(form.anio) };
    try {
      const r = editando
        ? await api.put<{ mensaje: string; nroVenta: string }>(`/ventas-moto/${editando.id}`, {
            ...datos,
            version: editando.version,
          })
        : await api.post<{ mensaje: string; nroVenta: string }>('/ventas-moto', datos);
      setExito(`${r.data.mensaje} (${r.data.nroVenta}).`); // MSG-48 / MSG-52
      setEditando(null);
      setForm(VACIO);
      setMostrarFormulario(false);
      await cargarVentas(filtros); // paso 9: actualiza TBL-12
    } catch (err) {
      setError(leerErrorApi(err)); // MSG-45 / MSG-46 / MSG-47: el usuario corrige y reintenta
    } finally {
      setGuardando(false);
    }
  };

  const columnas: Columna<FilaVentaMoto>[] = [
    { id: 'nroVenta', header: 'N.° venta', accessorFn: (v) => v.nroVenta },
    { id: 'fecha', header: 'Fecha', accessorFn: (v) => v.fecha, cell: ({ row }) => new Date(row.original.fecha).toLocaleString('es-PE') },
    {
      id: 'moto',
      header: 'Marca / Modelo',
      accessorFn: (v) => `${v.marca} ${v.modelo}`,
      cell: ({ row: { original: v } }) => (
        <>
          {v.marca} {v.modelo}
          {v.tipoVehiculo === 'MOTOCARGUERO' && <span className="text-muted-foreground"> (Motocarguero)</span>}
        </>
      ),
    },
    { id: 'anio', header: 'Año', accessorFn: (v) => v.anio, meta: { numerica: true } },
    { id: 'color', header: 'Color', accessorFn: (v) => v.color },
    { id: 'numeroMotor', header: 'N.° motor', accessorFn: (v) => v.numeroMotor },
    { id: 'numeroChasis', header: 'N.° chasis', accessorFn: (v) => v.numeroChasis },
    {
      id: 'precio',
      header: 'Precio',
      accessorFn: (v) => v.precio ?? 0,
      meta: { numerica: true },
      cell: ({ row: { original: v } }) =>
        v.precio == null ? (
          <span className="text-muted-foreground" title="Venta registrada antes de capturar el precio: no se puede facturar">Sin precio</span>
        ) : (
          soles(v.precio)
        ),
    },
    { id: 'cliente', header: 'Cliente', accessorFn: (v) => v.cliente ?? '—' },
    {
      id: 'estado',
      header: 'Estado',
      accessorFn: (v) => ETIQUETA_ESTADO[v.estado],
      cell: ({ row: { original: v } }) => <StatusBadge estado={v.estado}>{ETIQUETA_ESTADO[v.estado]}</StatusBadge>,
    },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: v } }) => (
        <div className="flex justify-end gap-1">
          {/* ILA-0013 BTN-27 Ver detalle */}
          <Button type="button" variant="ghost" size="sm" onClick={() => setVerDetalle(v)}>
            Ver detalle
          </Button>
          {/* ILA-0015 BTN-26 Eliminar: solo Gerente; el servidor verifica el comprobante (MSG-51) */}
          {puedeEditar && (
            <Button type="button" variant="ghost" size="sm" className="text-destructive-strong" disabled={mostrarFormulario || asociando !== null} onClick={() => void pedirEliminacion(v)}>
              Eliminar
            </Button>
          )}
          {/* CU-VEN-08 BTN-25 Editar: solo Gerente y sin comprobante (RN-VEN-12) */}
          {puedeEditar && v.estado !== 'COMPROBANTE_EMITIDO' && (
            <Button type="button" variant="ghost" size="sm" disabled={mostrarFormulario || asociando !== null} onClick={() => abrirEdicion(v)}>
              Editar
            </Button>
          )}
          {/* BTN-23 Asociar cliente */}
          {v.estado === 'SIN_CLIENTE' && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={asociando !== null}
              onClick={() => {
                setExito(null);
                setAsociando(v);
              }}
            >
              Asociar cliente
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-section">
      <PageHeader
        titulo="Venta de motos"
        acciones={
          !mostrarFormulario && (
            <Button
              type="button"
              onClick={() => {
                setExito(null);
                setMostrarFormulario(true);
              }}
            >
              Registrar venta
            </Button>
          )
        }
      />

      <Tabs value={vista} onValueChange={(v) => setVista(v as 'ventas' | 'comprobante')}>
        <TabsList>
          <TabsTrigger value="ventas">Ventas</TabsTrigger>
          <TabsTrigger value="comprobante">Generar comprobante</TabsTrigger>
        </TabsList>
      </Tabs>

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}

      {vista === 'comprobante' && (
        <ComprobanteVentaMoto
          alGenerar={() => {
            setExito(null);
            void cargarVentas(filtros);
          }}
        />
      )}

      {vista === 'ventas' && mostrarFormulario && (
        <form className={SUPERFICIE} onSubmit={guardar} noValidate>
          <TituloSeccion>{editando ? `Editar venta ${editando.nroVenta}` : 'Datos de la moto vendida'}</TituloSeccion>
          <div className={REJILLA}>
            <Campo etiqueta="Tipo de vehículo">
              <NativeSelect
                value={form.tipoVehiculo}
                onChange={(e) => setForm({ ...form, tipoVehiculo: e.target.value })}
                aria-invalid={error?.campo === 'tipoVehiculo'}
              >
                <option value="MOTO">Moto</option>
                <option value="MOTOCARGUERO">Motocarguero</option>
              </NativeSelect>
            </Campo>
            {CAMPOS.map(({ campo, id, etiqueta, tipo, ayuda }) => (
              <Campo
                key={campo}
                etiqueta={
                  <>
                    {etiqueta} <span className="font-normal text-muted-foreground">({id})</span>
                  </>
                }
              >
                <Input
                  type={tipo ?? 'text'}
                  placeholder={ayuda}
                  inputMode={campo === 'precio' ? 'decimal' : undefined}
                  value={form[campo]}
                  onChange={(e) => setForm({ ...form, [campo]: e.target.value })}
                  aria-invalid={error?.campo === campo}
                />
              </Campo>
            ))}
          </div>
          {error && (
            <Mensaje tono="error">
              {error.codigo && <strong>{error.codigo}: </strong>}
              {error.mensaje}
            </Mensaje>
          )}
          <Acciones>
            <Button type="button" variant="outline" onClick={cancelar} disabled={guardando}>
              Cancelar
            </Button>
            <Button type="submit" disabled={guardando}>
              {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Guardar'}
            </Button>
          </Acciones>
        </form>
      )}

      {vista === 'ventas' && asociando && <AsociarCliente key={asociando.id} venta={asociando} alTerminar={terminarAsociacion} />}

      {vista === 'ventas' && (
        <section className="flex flex-col gap-3">
          <TituloSeccion detalle={`(${ventas.length} registros)`}>
            {soloSinCliente ? 'Ventas pendientes de asociar cliente' : 'Ventas registradas'}
          </TituloSeccion>
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              void cargarVentas(filtros);
            }}
          >
            {FILTROS.map(({ campo, etiqueta }) => (
              <Campo key={campo} etiqueta={etiqueta} className="w-full sm:w-44">
                <Input value={filtros[campo]} onChange={(e) => setFiltros({ ...filtros, [campo]: e.target.value })} />
              </Campo>
            ))}
            <Button type="submit" variant="outline">
              Buscar
            </Button>
            <Button type="button" variant="ghost" onClick={limpiarFiltros}>
              Limpiar filtro
            </Button>
            <label className="flex h-9 items-center gap-2 text-sm">
              <Checkbox checked={soloSinCliente} onCheckedChange={(v) => setSoloSinCliente(v === true)} />
              Solo sin cliente
            </label>
          </form>
          {errorListado && <Mensaje tono="error">{errorListado}</Mensaje>}
          <DataTable
            columnas={columnas}
            datos={ventas}
            idDeFila={(v) => String(v.id)}
            vacio={
              soloSinCliente
                ? 'MSG-56: No existen ventas pendientes de asociación de cliente en el sistema.'
                : (mensajeVacio ?? 'Cargando…')
            }
          />
        </section>
      )}

      {verDetalle && <ModalDetalleVenta venta={verDetalle} cerrar={() => setVerDetalle(null)} />}
      {aEliminar && (
        <ModalEliminarVenta
          ventaId={aEliminar.id}
          advertencia={aEliminar.advertencia}
          alEliminar={terminarEliminacion}
          cancelar={() => {
            setAEliminar(null);
            void cargarVentas(filtros);
          }}
        />
      )}
    </section>
  );
}
