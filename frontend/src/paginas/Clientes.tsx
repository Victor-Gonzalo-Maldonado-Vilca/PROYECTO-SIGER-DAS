import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Eye, History, Pencil, UserCheck, UserX } from 'lucide-react';
import { Codigo, DosLineas } from '@/componentes/celdas';
import { EstadoClienteBadge } from '@/componentes/ClientesComun';
import { FormularioCliente, VACIO, type Formulario } from '@/componentes/ClientesFormulario';
import { DetalleCliente, HistorialDelCliente } from '@/componentes/ClientesModales';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { RowActions } from '@/componentes/RowActions';
import { FormSheet } from '@/componentes/SidePanel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import type { Cliente, EstadoCliente, HistorialCliente, Usuario } from '../tipos';

// MOD-05 Clientes (EDU-0020): padrón CU-CLI-02, registro CU-CLI-01, edición CU-CLI-03, detalle, historial CU-CLI-05 y baja CU-CLI-04 (solo Gerente).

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

  const columnas: Columna<Cliente>[] = [
    {
      id: 'nombre',
      header: 'Cliente',
      accessorFn: (c) => c.nombre,
      meta: { clase: 'min-w-56' },
      cell: ({ row: { original: c } }) => (
        <DosLineas
          principal={c.nombre}
          secundario={
            c.numeroDocumento ? (
              <>
                {c.tipoDocumento} <Codigo>{c.numeroDocumento}</Codigo>
              </>
            ) : (
              <span title="Registrado en el taller sin documento">Sin documento</span>
            )
          }
        />
      ),
    },
    {
      id: 'contacto',
      header: 'Contacto',
      accessorFn: (c) => c.telefono ?? c.correo ?? '',
      cell: ({ row: { original: c } }) =>
        c.telefono || c.correo ? <DosLineas principal={c.telefono ?? c.correo} secundario={c.telefono ? c.correo : undefined} /> : <span className="text-muted-foreground">—</span>,
    },
    { id: 'estado', header: 'Estado', accessorFn: (c) => c.estado, cell: ({ row }) => <EstadoClienteBadge estado={row.original.estado} /> },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: c } }) => (
        <RowActions
          etiqueta={c.nombre}
          acciones={[
            { etiqueta: 'Ver detalle', Icono: Eye, alSeleccionar: () => void verDetalle(c) },
            { etiqueta: 'Ver historial', Icono: History, alSeleccionar: () => void verHistorial(c) },
            { etiqueta: 'Editar', Icono: Pencil, deshabilitada: mostrarFormulario, alSeleccionar: () => abrirEdicion(c) },
            ...(esGerente
              ? [
                  {
                    etiqueta: c.estado === 'ACTIVO' ? 'Inhabilitar' : 'Reactivar',
                    Icono: c.estado === 'ACTIVO' ? UserX : UserCheck,
                    destructiva: c.estado === 'ACTIVO',
                    alSeleccionar: () => {
                      setErrorAccion(null);
                      setConfirmando({ cliente: c, accion: c.estado === 'ACTIVO' ? ('inhabilitar' as const) : ('reactivar' as const) });
                    },
                  },
                ]
              : []),
          ]}
        />
      ),
    },
  ];

  const textoConfirmar = confirmando?.accion === 'inhabilitar' ? 'Confirmar inhabilitación' : 'Confirmar reactivación';

  return (
    <section className="flex flex-col gap-section">
      <PageHeader
        titulo="Clientes"
        acciones={
          <Button type="button" onClick={abrirRegistro}>
            Registrar cliente
          </Button>
        }
      />

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {errorListado && <Mensaje tono="error">{errorListado}</Mensaje>}

      <FormSheet
        abierto={mostrarFormulario}
        titulo={editando ? `Editar cliente ${editando.nombre}` : 'Nuevo cliente'}
        alCerrar={cancelar}
        alEnviar={(e) => void guardar(e)}
        etiquetaEnviar={editando ? 'Guardar cambios' : 'Guardar'}
        ocupado={guardando}
      >
        <FormularioCliente editando={editando} form={form} setForm={setForm} error={error} />
      </FormSheet>

      <DataTable
        columnas={columnas}
        datos={clientes}
        idDeFila={(c) => String(c.id)}
        cargando={!cargado && clientes.length === 0}
        vacio="No se encontraron clientes que coincidan con la búsqueda." // MSG-103
        alAbrirFila={(c) => void verDetalle(c)}
        herramientas={
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void recargar();
            }}
          >
            <Input
              aria-label="DNI, RUC, nombre o teléfono"
              placeholder="DNI, RUC, nombre o teléfono"
              className="w-full sm:w-72"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            <NativeSelect aria-label="Estado" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value as '' | EstadoCliente)}>
              <option value="ACTIVO">Activos</option>
              <option value="INACTIVO">Inactivos</option>
              <option value="">Todos</option>
            </NativeSelect>
            <Button type="submit" variant="outline">
              Buscar
            </Button>
          </form>
        }
      />

      {detalle && <DetalleCliente cliente={detalle} cerrar={() => setDetalle(null)} />}

      {historial && <HistorialDelCliente historial={historial} cerrar={() => setHistorial(null)} />}

      {/* LBL-04: confirmación de la baja lógica */}
      {confirmando && (
        <ConfirmDialog
          abierto
          destructivo={confirmando.accion === 'inhabilitar'}
          titulo={confirmando.accion === 'inhabilitar' ? 'Inhabilitar cliente' : 'Reactivar cliente'}
          descripcion={
            confirmando.accion === 'inhabilitar'
              ? `¿Confirma la baja lógica de ${confirmando.cliente.nombre}? No podrá asociarse a nuevas ventas ni órdenes de servicio, pero su historial se conserva.`
              : `¿Reactivar a ${confirmando.cliente.nombre}? Podrá volver a asociarse a ventas y órdenes de servicio.`
          }
          textoConfirmar={textoConfirmar}
          textoOcupado={textoConfirmar}
          alConfirmar={() => void confirmarCambioEstado()}
          alCancelar={() => setConfirmando(null)}
        >
          {errorAccion && <Mensaje tono="error">{errorAccion}</Mensaje>}
        </ConfirmDialog>
      )}
    </section>
  );
}
