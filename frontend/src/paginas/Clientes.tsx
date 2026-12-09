import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { HistoryIcon, EyeIcon, PencilIcon, PlusIcon, SearchIcon, UserMinusIcon, UserPlusIcon, UsersIcon } from 'lucide-react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import type { Cliente, EstadoCliente, HistorialCliente, Usuario } from '../tipos';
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
  const [exito, setExito] = useState<string | null>(null);

  // Modales
  const [detalle, setDetalle] = useState<Cliente | null>(null);
  const [historial, setHistorial] = useState<HistorialCliente | null>(null);
  const [pestana, setPestana] = useState<Pestana>('vehiculos');
  const [confirmando, setConfirmando] = useState<{ cliente: Cliente; accion: 'inhabilitar' | 'reactivar' } | null>(
    null,
  );
  const [errorAccion, setErrorAccion] = useState<string | null>(null);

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
    setExito(null);
    setError(null);
    setEditando(null);
    setForm(VACIO);
    setMostrarFormulario(true);
  };

  // BTN-03 Editar: carga los datos vigentes (INT-052)
  const abrirEdicion = (c: Cliente) => {
    setExito(null);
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // BTN-02 Cancelar: descarta los datos sin tocar la base de datos.
  const cancelar = () => {
    setForm(VACIO);
    setError(null);
    setEditando(null);
    setMostrarFormulario(false);
  };

  // BTN-01 Guardar / Guardar cambios
  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setExito(null);
    setGuardando(true);
    // En edición, un cliente del taller sin documento puede seguir sin él si se deja vacío.
    const datos = { ...form, tipoDocumento: form.numeroDocumento.trim() ? form.tipoDocumento : '' };
    try {
      const r = editando
        ? await api.put<{ mensaje: string }>(`/clientes/${editando.id}`, { ...datos, version: editando.version })
        : await api.post<{ mensaje: string }>('/clientes', datos);
      setExito(r.data.mensaje); // MSG-101 / MSG-104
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
    try {
      const { cliente, accion } = confirmando;
      const r = await api.post<{ mensaje: string }>(`/clientes/${cliente.id}/${accion}`, { version: cliente.version });
      setConfirmando(null);
      setExito(r.data.mensaje); // MSG-105
      await recargar();
    } catch (err) {
      const e = leerErrorApi(err);
      setErrorAccion(e.codigo ? `${e.codigo}: ${e.mensaje}` : e.mensaje); // MSG-106
    }
  };

  const esRuc = form.tipoDocumento === 'RUC';
  const sinDocumentoPrevio = editando !== null && editando.numeroDocumento === null;

  const accionesDe = (c: Cliente): Accion[] => [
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

  const campoTexto = (
    clave: keyof Formulario,
    etiqueta: React.ReactNode,
    atributos: Omit<React.ComponentProps<typeof Input>, 'id' | 'value' | 'onChange'> = {},
  ) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`cliente-${clave}`}>{etiqueta}</Label>
      <Input
        id={`cliente-${clave}`}
        value={form[clave]}
        onChange={(e) => setForm({ ...form, [clave]: e.target.value })}
        aria-invalid={error?.campo === clave || undefined}
        {...atributos}
      />
    </div>
  );
  const opcional = <span className="font-normal text-muted-foreground">(opcional)</span>;

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={UsersIcon}
        titulo="Clientes"
        acciones={
          !mostrarFormulario && (
            <Button onClick={abrirRegistro}>
              <PlusIcon /> Registrar cliente
            </Button>
          )
        }
      />

      {exito && <Alerta tono="exito">{exito}</Alerta>}

      {mostrarFormulario && (
        <Card>
          <form onSubmit={guardar} noValidate className="flex flex-col gap-6">
            <CardHeader>
              <CardTitle>{editando ? `Editar cliente ${editando.nombre}` : 'Nuevo cliente'}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {sinDocumentoPrevio && (
                <Alerta tono="aviso">
                  Este cliente se registró en el taller sin documento. Complete su DNI o RUC para poder venderle una moto o
                  emitirle un comprobante.
                </Alerta>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cliente-tipoDocumento">Tipo de documento</Label>
                  <NativeSelect
                    id="cliente-tipoDocumento"
                    value={form.tipoDocumento}
                    onChange={(e) => setForm({ ...form, tipoDocumento: e.target.value })}
                    aria-invalid={error?.campo === 'tipoDocumento' || undefined}
                  >
                    <option value="DNI">DNI (persona natural)</option>
                    <option value="RUC">RUC (persona jurídica)</option>
                  </NativeSelect>
                </div>
                {campoTexto('numeroDocumento', 'N.° de documento', {
                  inputMode: 'numeric',
                  maxLength: 11,
                  placeholder: esRuc ? '11 dígitos' : '8 dígitos',
                })}
                {campoTexto('nombre', esRuc ? 'Razón social' : 'Nombres y apellidos', { maxLength: 150 })}
                {campoTexto('telefono', <>Teléfono / celular {opcional}</>, { inputMode: 'tel', placeholder: '9XXXXXXXX' })}
                {campoTexto('correo', <>Correo electrónico {opcional}</>, { type: 'email', maxLength: 100 })}
                {campoTexto('direccion', <>{esRuc ? 'Dirección fiscal' : 'Dirección domiciliaria'} {opcional}</>, { maxLength: 200 })}
              </div>
              {error && (
                <Alerta tono="error">
                  {error.codigo && <strong>{error.codigo}: </strong>}
                  {error.mensaje}
                </Alerta>
              )}
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="secondary" onClick={cancelar} disabled={guardando}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={guardando}>
                  {guardando && <Spinner />}
                  {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Guardar'}
                </Button>
              </div>
            </CardContent>
          </form>
        </Card>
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
            <SearchIcon /> Buscar
          </Button>
        </form>
        {errorListado && <Alerta tono="error">{errorListado}</Alerta>}
        <TablaDatos
          columnas={['Documento', 'Nombres / Razón social', 'Teléfono', 'Correo', 'Estado', '']}
          filas={clientes.length}
          vacio={{
            titulo: cargado ? 'MSG-103: No se encontraron clientes que coincidan con la búsqueda.' : 'Cargando…',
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
              <TableCell>
                <div className="flex items-center justify-end gap-1">
                  <Button variant="secondary" size="sm" onClick={() => void verDetalle(c)}>
                    <EyeIcon /> Ver detalle
                  </Button>
                  <MenuAcciones etiqueta={`Más acciones de ${c.nombre}`} acciones={accionesDe(c)} />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>

      {/* INT_051_DETALLE: solo lectura (RN-CLI-03) */}
      {detalle && (
        <Dialogo titulo="Ficha del cliente" alCerrar={() => setDetalle(null)} pie={<Button onClick={() => setDetalle(null)}>Cerrar</Button>}>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[max-content_1fr]">
            {[
              ['Documento', detalle.numeroDocumento ? `${detalle.tipoDocumento} ${detalle.numeroDocumento}` : 'Sin documento'],
              [detalle.tipoDocumento === 'RUC' ? 'Razón social' : 'Nombres y apellidos', detalle.nombre],
              ['Teléfono', detalle.telefono ?? '—'],
              ['Correo', detalle.correo ?? '—'],
              ['Dirección', detalle.direccion ?? '—'],
            ].map(([etiqueta, valor]) => (
              <div key={etiqueta} className="contents">
                <dt className="font-medium text-muted-foreground">{etiqueta}</dt>
                <dd className="break-words">{valor}</dd>
              </div>
            ))}
            <dt className="font-medium text-muted-foreground">Estado</dt>
            <dd>
              <EtiquetaEstado tono={tonoDe(detalle.estado)} punto>
                {ETIQUETA_ESTADO[detalle.estado]}
              </EtiquetaEstado>
            </dd>
            <dt className="font-medium text-muted-foreground">Registrado el</dt>
            <dd>{fecha(detalle.fechaRegistro)}</dd>
          </dl>
        </Dialogo>
      )}

      {/* INT-055: historial vehicular y comercial (CU-CLI-05) */}
      {historial && (
        <Dialogo
          ancho="extra"
          titulo={
            <span className="flex flex-wrap items-center gap-2">
              Historial de {historial.cliente.nombre}
              <EtiquetaEstado tono={tonoDe(historial.cliente.estado)} punto>
                {ETIQUETA_ESTADO[historial.cliente.estado]}
              </EtiquetaEstado>
            </span>
          }
          alCerrar={() => setHistorial(null)}
          pie={<Button onClick={() => setHistorial(null)}>Cerrar</Button>}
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
        </Dialogo>
      )}

      {/* LBL-04: confirmación de la baja lógica */}
      {confirmando && (
        <Dialogo
          titulo={confirmando.accion === 'inhabilitar' ? 'Inhabilitar cliente' : 'Reactivar cliente'}
          alCerrar={() => setConfirmando(null)}
          pie={
            <>
              <Button variant="secondary" onClick={() => setConfirmando(null)}>
                Cancelar
              </Button>
              <Button variant={confirmando.accion === 'inhabilitar' ? 'destructive' : 'default'} onClick={() => void confirmarCambioEstado()}>
                {confirmando.accion === 'inhabilitar' ? 'Confirmar inhabilitación' : 'Confirmar reactivación'}
              </Button>
            </>
          }
        >
          <p className="text-sm">
            {confirmando.accion === 'inhabilitar'
              ? `¿Confirma la baja lógica de ${confirmando.cliente.nombre}? No podrá asociarse a nuevas ventas ni órdenes de servicio, pero su historial se conserva.`
              : `¿Reactivar a ${confirmando.cliente.nombre}? Podrá volver a asociarse a ventas y órdenes de servicio.`}
          </p>
          {errorAccion && <Alerta tono="error">{errorAccion}</Alerta>}
        </Dialogo>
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
