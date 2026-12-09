import { useCallback, useEffect, useState } from 'react';
import { BikeIcon, EyeIcon, PencilIcon, SearchIcon, Trash2Icon, UserCheckIcon } from 'lucide-react';
import { toast } from 'sonner';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { AsociarCliente } from '../componentes/AsociarCliente';
import { ComprobanteVentaMoto } from '../componentes/ComprobanteVentaMoto';
import { ETIQUETA_ESTADO_VENTA, ModalDetalleVenta, ModalEliminarVenta, TONO_ESTADO_VENTA } from '../componentes/ModalesVentaMoto';
import type { FilaVentaMoto, Usuario } from '../tipos';
import { Alerta } from '@/componentes/Alerta';
import { BotonNuevo } from '@/componentes/BotonNuevo';
import { Campo } from '@/componentes/Campo';
import { DialogoFormulario } from '@/componentes/DialogoFormulario';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { EtiquetaEstado } from '@/componentes/EtiquetaEstado';
import { MenuAcciones, type Accion } from '@/componentes/MenuAcciones';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Checkbox } from '@/componentes/ui/checkbox';
import { Input } from '@/componentes/ui/input';
import { Label } from '@/componentes/ui/label';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Tabs, TabsList, TabsTrigger } from '@/componentes/ui/tabs';
import { TableCell, TableRow } from '@/componentes/ui/table';

/**
 * INT-012 — Gestión de Venta de Motos (EDU-0004).
 * Formulario de ILA-0012 (INP-30 a INP-35, BTN-01 Guardar, BTN-02 Cancelar)
 * y listado de ventas TBL-12.
 */

const VACIO = { marca: '', modelo: '', anio: '', color: '', numeroMotor: '', numeroChasis: '', precio: '', tipoVehiculo: 'MOTO' };
type Formulario = typeof VACIO;

const CAMPOS: Array<{ campo: keyof Formulario; etiqueta: string; tipo?: string; ayuda?: string }> = [
  { campo: 'marca', etiqueta: 'Marca' },
  { campo: 'modelo', etiqueta: 'Modelo' },
  { campo: 'anio', etiqueta: 'Año', tipo: 'number' },
  { campo: 'color', etiqueta: 'Color' },
  { campo: 'numeroMotor', etiqueta: 'N.° de motor' },
  { campo: 'numeroChasis', etiqueta: 'N.° de chasis' },
  // Adición al catálogo: ILA-0012 no lo pide, pero la boleta (ILA-0018) necesita el monto.
  { campo: 'precio', etiqueta: 'Precio de venta (S/, IGV incluido)', ayuda: 'Ej.: 5490.00' },
];

const FILTROS_VACIOS = { nroVenta: '', numeroMotor: '', numeroChasis: '', cliente: '' };

interface ListadoVentas {
  ventas: FilaVentaMoto[];
  total: number;
  mensaje: { codigo: string; texto: string } | null;
}

const soles = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function VentasMoto({ usuario }: { usuario?: Usuario }) {
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  // CU-VEN-08: venta en edición (null = registro nuevo). Solo el Gerente puede editar.
  const [editando, setEditando] = useState<FilaVentaMoto | null>(null);
  const puedeEditar = usuario?.rol === 'GERENTE';
  const [form, setForm] = useState<Formulario>(VACIO);
  const [error, setError] = useState<ErrorApi | null>(null);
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
        setMensajeVacio(r.data.mensaje ? r.data.mensaje.texto : null);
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
    toast.success(mensaje);
    void cargarVentas(filtros);
  };

  const terminarAsociacion = (mensaje?: string) => {
    setAsociando(null);
    if (mensaje) {
      toast.success(mensaje);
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
  };

  // BTN-01 Guardar (registro) / BTN-40 Guardar cambios (edición)
  const guardar = async () => {
    setError(null);
    setGuardando(true);
    const datos = { ...form, anio: form.anio === '' ? '' : Number(form.anio) };
    try {
      const r = editando
        ? await api.put<{ mensaje: string; nroVenta: string }>(`/ventas-moto/${editando.id}`, {
            ...datos,
            version: editando.version,
          })
        : await api.post<{ mensaje: string; nroVenta: string }>('/ventas-moto', datos);
      toast.success(`${r.data.mensaje} (${r.data.nroVenta}).`);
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

  const bloqueado = mostrarFormulario || asociando !== null;

  const accionesDe = (v: FilaVentaMoto): Accion[] => {
    const acciones: Accion[] = [{ etiqueta: 'Ver detalle', icono: EyeIcon, alSeleccionar: () => setVerDetalle(v) }];
    // BTN-23 Asociar cliente
    if (v.estado === 'SIN_CLIENTE') {
      acciones.push({ etiqueta: 'Asociar cliente', icono: UserCheckIcon, deshabilitada: bloqueado, alSeleccionar: () => setAsociando(v) });
    }
    // CU-VEN-08 Editar: solo Gerente y sin comprobante (RN-VEN-12)
    if (puedeEditar && v.estado !== 'COMPROBANTE_EMITIDO') {
      acciones.push({ etiqueta: 'Editar', icono: PencilIcon, deshabilitada: bloqueado, alSeleccionar: () => abrirEdicion(v) });
    }
    // ILA-0015 Eliminar: solo Gerente; el servidor verifica el comprobante
    if (puedeEditar) {
      acciones.push({
        etiqueta: 'Eliminar',
        icono: Trash2Icon,
        destructiva: true,
        deshabilitada: bloqueado,
        alSeleccionar: () => void pedirEliminacion(v),
      });
    }
    return acciones;
  };

  const campoFiltro = (clave: keyof typeof FILTROS_VACIOS, etiqueta: string, placeholder: string) => (
    <Input
      aria-label={etiqueta}
      placeholder={placeholder}
      className="w-40 max-w-full"
      value={filtros[clave]}
      onChange={(e) => setFiltros({ ...filtros, [clave]: e.target.value })}
    />
  );

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={BikeIcon}
        titulo="Venta de motos"
        acciones={vista === 'ventas' && <BotonNuevo entidad="venta de moto" femenino onClick={() => setMostrarFormulario(true)} />}
      />

      <Tabs value={vista} onValueChange={(v) => setVista(v as 'ventas' | 'comprobante')}>
        <TabsList>
          <TabsTrigger value="ventas">Ventas</TabsTrigger>
          <TabsTrigger value="comprobante">Generar comprobante</TabsTrigger>
        </TabsList>
      </Tabs>

      {vista === 'comprobante' && <ComprobanteVentaMoto alGenerar={() => void cargarVentas(filtros)} />}

      {vista === 'ventas' && mostrarFormulario && (
        <DialogoFormulario
          titulo={editando ? `Editar venta ${editando.nroVenta}` : 'Datos de la moto vendida'}
          icono={BikeIcon}
          ancho="amplio"
          etiquetaEnviar={editando ? 'Guardar cambios' : 'Guardar'}
          enviando={guardando}
          error={error?.mensaje}
          alCerrar={cancelar}
          alEnviar={() => void guardar()}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo id="venta-tipoVehiculo" etiqueta="Tipo de vehículo">
              <NativeSelect
                value={form.tipoVehiculo}
                onChange={(e) => setForm({ ...form, tipoVehiculo: e.target.value })}
                aria-invalid={error?.campo === 'tipoVehiculo' || undefined}
              >
                <option value="MOTO">Moto</option>
                <option value="MOTOCARGUERO">Motocarguero</option>
              </NativeSelect>
            </Campo>
            {CAMPOS.map(({ campo, etiqueta, tipo, ayuda }) => (
              <Campo key={campo} id={`venta-${campo}`} etiqueta={etiqueta}>
                <Input
                  type={tipo ?? 'text'}
                  placeholder={ayuda}
                  inputMode={campo === 'precio' ? 'decimal' : undefined}
                  value={form[campo]}
                  onChange={(e) => setForm({ ...form, [campo]: e.target.value })}
                  aria-invalid={error?.campo === campo || undefined}
                />
              </Campo>
            ))}
          </div>
        </DialogoFormulario>
      )}

      {vista === 'ventas' && asociando && <AsociarCliente key={asociando.id} venta={asociando} alTerminar={terminarAsociacion} />}

      {vista === 'ventas' && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold">
              {soloSinCliente ? 'Ventas pendientes de asociar cliente' : 'Ventas registradas'}{' '}
              <span className="text-sm font-normal text-muted-foreground">({ventas.length} registros)</span>
            </h2>
          </div>
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void cargarVentas(filtros);
            }}
          >
            {campoFiltro('nroVenta', 'N.° de venta', 'N.° de venta')}
            {campoFiltro('numeroMotor', 'N.° de motor', 'N.° de motor')}
            {campoFiltro('numeroChasis', 'N.° de chasis', 'N.° de chasis')}
            {campoFiltro('cliente', 'Nombre del cliente', 'Cliente')}
            <Button type="submit" variant="secondary">
              <SearchIcon data-icon="inline-start" /> Buscar
            </Button>
            <Button variant="secondary" onClick={limpiarFiltros}>
              Limpiar filtro
            </Button>
            <div className="flex items-center gap-2">
              <Checkbox id="venta-solo-sin-cliente" checked={soloSinCliente} onCheckedChange={(v) => setSoloSinCliente(v === true)} />
              <Label htmlFor="venta-solo-sin-cliente" className="whitespace-nowrap">
                Solo sin cliente
              </Label>
            </div>
          </form>
          {errorListado && <Alerta tono="error">{errorListado}</Alerta>}
          <TablaDatos
            columnas={['N.° venta', 'Fecha', 'Marca / Modelo', 'Año', 'Color', 'N.° motor', 'N.° chasis', 'Precio', 'Cliente', 'Estado', '']}
            filas={ventas.length}
            vacio={{
              titulo: soloSinCliente
                ? 'No existen ventas pendientes de asociación de cliente en el sistema.'
                : (mensajeVacio ?? 'Cargando…'),
              icono: BikeIcon,
            }}
          >
            {ventas.map((v) => {
              const acciones = accionesDe(v);
              return (
                <TableRow key={v.id}>
                  <TableCell>{v.nroVenta}</TableCell>
                  <TableCell>{new Date(v.fecha).toLocaleString('es-PE')}</TableCell>
                  <TableCell>
                    {v.marca} {v.modelo}
                    {v.tipoVehiculo === 'MOTOCARGUERO' && <span className="text-muted-foreground"> (Motocarguero)</span>}
                  </TableCell>
                  <TableCell>{v.anio}</TableCell>
                  <TableCell>{v.color}</TableCell>
                  <TableCell>{v.numeroMotor}</TableCell>
                  <TableCell>{v.numeroChasis}</TableCell>
                  <TableCell title={v.precio == null ? 'Venta registrada antes de capturar el precio: no se puede facturar' : ''}>
                    {v.precio == null ? <span className="text-muted-foreground">Sin precio</span> : soles(v.precio)}
                  </TableCell>
                  <TableCell>{v.cliente ?? '—'}</TableCell>
                  <TableCell>
                    <EtiquetaEstado tono={TONO_ESTADO_VENTA[v.estado]} punto>
                      {ETIQUETA_ESTADO_VENTA[v.estado]}
                    </EtiquetaEstado>
                  </TableCell>
                  <TableCell className="text-right">
                    <MenuAcciones etiqueta={`Acciones de ${v.nroVenta}`} acciones={acciones} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TablaDatos>
        </div>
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
