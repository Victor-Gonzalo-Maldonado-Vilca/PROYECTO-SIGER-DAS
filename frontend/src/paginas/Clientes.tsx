import { useCallback, useEffect, useState } from 'react';
import { HistoryIcon, EyeIcon, PencilIcon, SearchIcon, UserMinusIcon, UserPlusIcon, UsersIcon } from 'lucide-react';
import { toast } from 'sonner';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import type { Cliente, EstadoCliente, HistorialCliente, Usuario } from '../tipos';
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
import { Tabs, TabsList, TabsTrigger } from '@/componentes/ui/tabs';
import { TableCell, TableRow } from '@/componentes/ui/table';

/**
 * MOD-05 Clientes (EDU-0020).
 *  - INT-051 / TBL-12: padrón con INP-01 (DNI, RUC o nombre), SEL-01 (estado) y BTN-13 Buscar (CU-CLI-02).
 *  - INT-050 / INT-052: formulario de registro (CU-CLI-01) y edición (CU-CLI-03).
 *  - BTN-05 Ver detalle (solo lectura, RN-CLI-03), BTN-08 Ver historial (CU-CLI-05, INT-055).
 *  - BTN-04 Inhabilitar con confirmación LBL-04 (CU-CLI-04, solo Gerente).
 */

const VACIO = { tipoDocumento: 'DNI', numeroDocumento: '', nombre: '', telefono: '', correo: '', direccion: '' };
type Formulario = typeof VACIO;

const ETIQUETA_ESTADO: Record<EstadoCliente, string> = { ACTIVO: 'Activo', INACTIVO: 'Inactivo' };
const soles = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-PE');
const legible = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ');

// Tono por estado del dominio (DESIGN.md §8); lo no listado ahí cae en gris.
const TONOS: Record<string, Tono> = {
  ACTIVO: 'verde',
  INACTIVO: 'gris',
  RECEPCIONADO: 'gris',
  EN_PROCESO: 'azul',
  FINALIZADO: 'verde',
  ENTREGADO: 'verde',
  CANCELADO: 'rojo',
  PENDIENTE: 'azul',
  APROBADA: 'verde',
  RECHAZADA: 'rojo',
  BORRADOR: 'gris',
  LISTO: 'amarillo',
  GENERADO: 'amarillo',
  EMITIDO: 'verde',
  RECHAZADO: 'rojo',
};
const tonoDe = (estado: string): Tono => TONOS[estado] ?? 'gris';

type Pestana = 'vehiculos' | 'ordenes' | 'proformas' | 'comprobantes';
const PESTANAS: Array<{ clave: Pestana; titulo: string }> = [
  { clave: 'vehiculos', titulo: 'Vehículos' },
  { clave: 'ordenes', titulo: 'Mantenimientos / Reparaciones' },
  { clave: 'proformas', titulo: 'Proformas' },
  { clave: 'comprobantes', titulo: 'Comprobantes' },
];

export default function Clientes({ usuario }: { usuario?: Usuario }) {
  const esGerente = usuario?.rol === 'GERENTE';

  // TBL-12 y filtros
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'' | EstadoCliente>('ACTIVO');
  const [errorListado, setErrorListado] = useState<string | null>(null);
  const [cargado, setCargado] = useState(false);

  // Formulario (registro o edición)
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [editando, setEditando] = useState<Cliente | null>(null);
  const [form, setForm] = useState<Formulario>(VACIO);
  const [error, setError] = useState<ErrorApi | null>(null);
  const [guardando, setGuardando] = useState(false);

  // Modales
  const [detalle, setDetalle] = useState<Cliente | null>(null);
  const [historial, setHistorial] = useState<HistorialCliente | null>(null);
  const [pestana, setPestana] = useState<Pestana>('vehiculos');
  const [confirmando, setConfirmando] = useState<{ cliente: Cliente; accion: 'inhabilitar' | 'reactivar' } | null>(
    null,
  );
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);

  const cargar = useCallback(async (texto: string, estado: '' | EstadoCliente) => {
    try {
      const params: Record<string, string> = {};
      if (texto) params.q = texto;
      if (estado) params.estado = estado;
      const r = await api.get<Cliente[]>('/clientes', { params });
      setClientes(r.data);
      setErrorListado(null);
    } catch (err) {
      setErrorListado(leerErrorApi(err).mensaje);
    } finally {
      setCargado(true);
    }
  }, []);

  useEffect(() => {
    void cargar(busqueda.trim(), filtroEstado);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cargar, filtroEstado]);

  const recargar = () => cargar(busqueda.trim(), filtroEstado);

  const abrirRegistro = () => {
    setError(null);
    setEditando(null);
    setForm(VACIO);
    setMostrarFormulario(true);
  };

  // BTN-03 Editar: carga los datos vigentes (INT-052)
  const abrirEdicion = (c: Cliente) => {
    setError(null);
    setEditando(c);
    setForm({
      tipoDocumento: c.tipoDocumento ?? 'DNI',
      numeroDocumento: c.numeroDocumento ?? '',
      nombre: c.nombre,
      telefono: c.telefono ?? '',
      correo: c.correo ?? '',
      direccion: c.direccion ?? '',
    });
    setMostrarFormulario(true);
  };

  // BTN-02 Cancelar: descarta los datos sin tocar la base de datos.
  const cancelar = () => {
    setForm(VACIO);
    setError(null);
    setEditando(null);
    setMostrarFormulario(false);
  };

  // BTN-01 Guardar / Guardar cambios
  const guardar = async () => {
    setError(null);
    setGuardando(true);
    // En edición, un cliente del taller sin documento puede seguir sin él si se deja vacío.
    const datos = { ...form, tipoDocumento: form.numeroDocumento.trim() ? form.tipoDocumento : '' };
    try {
      const r = editando
        ? await api.put<{ mensaje: string }>(`/clientes/${editando.id}`, { ...datos, version: editando.version })
        : await api.post<{ mensaje: string }>('/clientes', datos);
      toast.success(r.data.mensaje);
      cancelar();
      await recargar();
    } catch (err) {
      setError(leerErrorApi(err)); // MSG-102, validaciones o conflicto de versión
    } finally {
      setGuardando(false);
    }
  };

  // BTN-05 Ver detalle (lectura fresca del servidor)
  const verDetalle = async (c: Cliente) => {
    try {
      setDetalle((await api.get<Cliente>(`/clientes/${c.id}`)).data);
    } catch (err) {
      setErrorListado(leerErrorApi(err).mensaje);
    }
  };

  // BTN-08 Ver historial (INT-055)
  const verHistorial = async (c: Cliente) => {
    try {
      setPestana('vehiculos');
      setHistorial((await api.get<HistorialCliente>(`/clientes/${c.id}/historial`)).data);
    } catch (err) {
      setErrorListado(leerErrorApi(err).mensaje);
    }
  };

  // LBL-04: confirmación de la baja lógica (o de la reactivación)
  const confirmarCambioEstado = async () => {
    if (!confirmando) return;
    setErrorAccion(null);
    setProcesando(true);
    try {
      const { cliente, accion } = confirmando;
      const r = await api.post<{ mensaje: string }>(`/clientes/${cliente.id}/${accion}`, { version: cliente.version });
      setConfirmando(null);
      toast.success(r.data.mensaje);
      await recargar();
    } catch (err) {
      const e = leerErrorApi(err);
      setErrorAccion(e.mensaje);
    } finally {
      setProcesando(false);
    }
  };

  const esRuc = form.tipoDocumento === 'RUC';
  const sinDocumentoPrevio = editando !== null && editando.numeroDocumento === null;

  const accionesDe = (c: Cliente): Accion[] => [
    { etiqueta: 'Ver detalle', icono: EyeIcon, alSeleccionar: () => void verDetalle(c) },
    { etiqueta: 'Historial', icono: HistoryIcon, alSeleccionar: () => void verHistorial(c) },
    { etiqueta: 'Editar', icono: PencilIcon, deshabilitada: mostrarFormulario, alSeleccionar: () => abrirEdicion(c) },
    ...(esGerente
      ? [
          {
            etiqueta: c.estado === 'ACTIVO' ? 'Inhabilitar' : 'Reactivar',
            icono: c.estado === 'ACTIVO' ? UserMinusIcon : UserPlusIcon,
            destructiva: c.estado === 'ACTIVO',
            alSeleccionar: () => {
              setErrorAccion(null);
              setConfirmando({ cliente: c, accion: c.estado === 'ACTIVO' ? 'inhabilitar' : 'reactivar' });
            },
          },
        ]
      : []),
  ];

  const campoTexto = (clave: keyof Formulario, etiqueta: string, atributos: Omit<React.ComponentProps<typeof Input>, 'id' | 'value' | 'onChange'> = {}) => (
    <Campo id={`cliente-${clave}`} etiqueta={etiqueta}>
      <Input value={form[clave]} onChange={(e) => setForm({ ...form, [clave]: e.target.value })} aria-invalid={error?.campo === clave || undefined} {...atributos} />
    </Campo>
  );
  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina icono={UsersIcon} titulo="Clientes" acciones={<BotonNuevo entidad="cliente" onClick={abrirRegistro} />} />

      {mostrarFormulario && (
        <DialogoFormulario
          titulo={editando ? `Editar cliente ${editando.nombre}` : 'Nuevo cliente'}
          icono={editando ? PencilIcon : UserPlusIcon}
          etiquetaEnviar={editando ? 'Guardar cambios' : 'Guardar'}
          enviando={guardando}
          error={error?.mensaje}
          alCerrar={cancelar}
          alEnviar={() => void guardar()}
        >
          {sinDocumentoPrevio && (
            <Alerta tono="aviso">
              Este cliente se registró en el taller sin documento. Complete su DNI o RUC para poder venderle una moto o emitirle un comprobante.
            </Alerta>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo id="cliente-tipoDocumento" etiqueta="Tipo de documento">
              <NativeSelect
                value={form.tipoDocumento}
                onChange={(e) => setForm({ ...form, tipoDocumento: e.target.value })}
                aria-invalid={error?.campo === 'tipoDocumento' || undefined}
              >
                <option value="DNI">DNI (persona natural)</option>
                <option value="RUC">RUC (persona jurídica)</option>
              </NativeSelect>
            </Campo>
            {campoTexto('numeroDocumento', 'N.° de documento', {
              inputMode: 'numeric',
              maxLength: 11,
              placeholder: esRuc ? '11 dígitos' : '8 dígitos',
            })}
            {campoTexto('nombre', esRuc ? 'Razón social' : 'Nombres y apellidos', { maxLength: 150 })}
            {campoTexto('telefono', 'Teléfono / celular (opcional)', { inputMode: 'tel', placeholder: '9XXXXXXXX' })}
            {campoTexto('correo', 'Correo electrónico (opcional)', { type: 'email', maxLength: 100 })}
            {campoTexto('direccion', `${esRuc ? 'Dirección fiscal' : 'Dirección domiciliaria'} (opcional)`, { maxLength: 200 })}
          </div>
        </DialogoFormulario>
      )}

      <div className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Padrón de clientes</h2>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void recargar();
          }}
        >
          <Input
            aria-label="Buscar cliente"
            className="w-72 max-w-full"
            placeholder="DNI, RUC, nombre o teléfono"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          <NativeSelect
            aria-label="Estado del cliente"
            className="w-36"
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value as '' | EstadoCliente)}
          >
            <option value="ACTIVO">Activos</option>
            <option value="INACTIVO">Inactivos</option>
            <option value="">Todos</option>
          </NativeSelect>
          <Button type="submit">
            <SearchIcon data-icon="inline-start" /> Buscar
          </Button>
        </form>
        {errorListado && <Alerta tono="error">{errorListado}</Alerta>}
        <TablaDatos
          columnas={['Documento', 'Nombres / Razón social', 'Teléfono', 'Correo', 'Estado', '']}
          filas={clientes.length}
          vacio={{
            titulo: cargado ? 'No se encontraron clientes que coincidan con la búsqueda.' : 'Cargando…',
            icono: UsersIcon,
          }}
        >
          {clientes.map((c) => (
            <TableRow key={c.id}>
              <TableCell>
                {c.numeroDocumento ? (
                  <>
                    <span className="text-muted-foreground">{c.tipoDocumento}</span> {c.numeroDocumento}
                  </>
                ) : (
                  <span className="text-muted-foreground" title="Registrado en el taller sin documento">
                    Sin documento
                  </span>
                )}
              </TableCell>
              <TableCell>{c.nombre}</TableCell>
              <TableCell>{c.telefono ?? '—'}</TableCell>
              <TableCell>{c.correo ?? '—'}</TableCell>
              <TableCell>
                <EtiquetaEstado tono={tonoDe(c.estado)} punto>
                  {ETIQUETA_ESTADO[c.estado]}
                </EtiquetaEstado>
              </TableCell>
              <TableCell className="text-right">
                <MenuAcciones etiqueta={`Acciones de ${c.nombre}`} acciones={accionesDe(c)} />
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>

      {/* INT_051_DETALLE: solo lectura (RN-CLI-03) */}
      {detalle && (
        <DialogoDetalle
          icono={UsersIcon}
          titulo="Ficha del cliente"
          subtitulo={detalle.nombre}
          estado={
            <EtiquetaEstado tono={tonoDe(detalle.estado)} punto>
              {ETIQUETA_ESTADO[detalle.estado]}
            </EtiquetaEstado>
          }
          secciones={[
            {
              campos: [
                { etiqueta: 'Documento', valor: detalle.numeroDocumento ? `${detalle.tipoDocumento} ${detalle.numeroDocumento}` : 'Sin documento' },
                { etiqueta: detalle.tipoDocumento === 'RUC' ? 'Razón social' : 'Nombres y apellidos', valor: detalle.nombre },
                { etiqueta: 'Teléfono', valor: detalle.telefono },
                { etiqueta: 'Correo', valor: detalle.correo },
                { etiqueta: 'Dirección', valor: detalle.direccion, completo: true },
                { etiqueta: 'Registrado el', valor: fecha(detalle.fechaRegistro) },
              ],
            },
          ]}
          alCerrar={() => setDetalle(null)}
        />
      )}

      {/* INT-055: historial vehicular y comercial (CU-CLI-05) */}
      {historial && (
        <DialogoDetalle
          icono={HistoryIcon}
          ancho="extra"
          titulo={`Historial de ${historial.cliente.nombre}`}
          estado={
            <EtiquetaEstado tono={tonoDe(historial.cliente.estado)} punto>
              {ETIQUETA_ESTADO[historial.cliente.estado]}
            </EtiquetaEstado>
          }
          alCerrar={() => setHistorial(null)}
        >
          <Tabs value={pestana} onValueChange={(v) => setPestana(v as Pestana)}>
            <TabsList>
              {PESTANAS.map((p) => (
                <TabsTrigger key={p.clave} value={p.clave}>
                  {p.titulo} ({historial[p.clave].length})
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <TablaHistorial historial={historial} pestana={pestana} />
        </DialogoDetalle>
      )}

      {/* LBL-04: confirmación de la baja lógica (o de la reactivación) */}
      {confirmando && (
        <DialogoConfirmacion
          titulo={confirmando.accion === 'inhabilitar' ? 'Inhabilitar cliente' : 'Reactivar cliente'}
          descripcion={
            confirmando.accion === 'inhabilitar'
              ? `¿Confirma la baja lógica de ${confirmando.cliente.nombre}? No podrá asociarse a nuevas ventas ni órdenes de servicio, pero su historial se conserva.`
              : `¿Reactivar a ${confirmando.cliente.nombre}? Podrá volver a asociarse a ventas y órdenes de servicio.`
          }
          destructiva={confirmando.accion === 'inhabilitar'}
          etiquetaConfirmar={confirmando.accion === 'inhabilitar' ? 'Confirmar inhabilitación' : 'Confirmar reactivación'}
          etiquetaProcesando="Procesando…"
          procesando={procesando}
          error={errorAccion}
          alConfirmar={() => void confirmarCambioEstado()}
          alCerrar={() => setConfirmando(null)}
        />
      )}
    </section>
  );
}

function TablaHistorial({ historial, pestana }: { historial: HistorialCliente; pestana: Pestana }) {
  const vacio = { titulo: 'No se registran operaciones en este rubro.', icono: HistoryIcon };
  const sinDato = <span className="text-muted-foreground">Sin placa</span>;

  if (pestana === 'vehiculos') {
    return (
      <TablaDatos columnas={['Placa', 'Marca / Modelo', 'Año', 'Color', 'Origen']} filas={historial.vehiculos.length} vacio={vacio}>
        {historial.vehiculos.map((v) => (
          <TableRow key={v.motoId}>
            <TableCell>{v.placa ?? sinDato}</TableCell>
            <TableCell>{[v.marca, v.modelo].filter(Boolean).join(' ') || '—'}</TableCell>
            <TableCell>{v.anio ?? '—'}</TableCell>
            <TableCell>{v.color ?? '—'}</TableCell>
            <TableCell>
              {v.origen === 'COMPRA'
                ? `Comprada (${v.nroVenta}${v.fechaVenta ? `, ${fecha(v.fechaVenta)}` : ''})`
                : 'Atendida en el taller'}
            </TableCell>
          </TableRow>
        ))}
      </TablaDatos>
    );
  }

  if (pestana === 'ordenes') {
    return (
      <TablaDatos columnas={['N.° orden', 'Fecha', 'Placa', 'Tipo', 'Descripción', 'Estado']} filas={historial.ordenes.length} vacio={vacio}>
        {historial.ordenes.map((o) => (
          <TableRow key={o.id}>
            <TableCell>{o.nroOrden}</TableCell>
            <TableCell>{fecha(o.fechaRecepcion)}</TableCell>
            <TableCell>{o.placa ?? '—'}</TableCell>
            <TableCell>{legible(o.tipoServicio)}</TableCell>
            <TableCell className="whitespace-normal">{o.descripcion}</TableCell>
            <TableCell>
              <EtiquetaEstado tono={tonoDe(o.estado)} punto>
                {legible(o.estado)}
              </EtiquetaEstado>
            </TableCell>
          </TableRow>
        ))}
      </TablaDatos>
    );
  }

  if (pestana === 'proformas') {
    return (
      <TablaDatos columnas={['N.°', 'Fecha', 'Orden', 'Total', 'Estado']} filas={historial.proformas.length} vacio={vacio}>
        {historial.proformas.map((p) => (
          <TableRow key={p.id}>
            <TableCell>{p.id}</TableCell>
            <TableCell>{fecha(p.fecha)}</TableCell>
            <TableCell>{p.nroOrden ?? '—'}</TableCell>
            <TableCell>{soles(p.total)}</TableCell>
            <TableCell>
              <EtiquetaEstado tono={tonoDe(p.estado)} punto>
                {legible(p.estado)}
              </EtiquetaEstado>
            </TableCell>
          </TableRow>
        ))}
      </TablaDatos>
    );
  }

  return (
    <TablaDatos columnas={['Comprobante', 'Fecha', 'Transacción', 'Total', 'Estado']} filas={historial.comprobantes.length} vacio={vacio}>
      {historial.comprobantes.map((c) => (
        <TableRow key={c.id}>
          <TableCell>
            {legible(c.tipo)} {c.numero}
          </TableCell>
          <TableCell>{fecha(c.fechaEmision)}</TableCell>
          <TableCell>{c.transaccion}</TableCell>
          <TableCell>{soles(c.montoTotal)}</TableCell>
          <TableCell>
            <EtiquetaEstado tono={tonoDe(c.estado)} punto>
              {legible(c.estado)}
            </EtiquetaEstado>
          </TableCell>
        </TableRow>
      ))}
    </TablaDatos>
  );
}
