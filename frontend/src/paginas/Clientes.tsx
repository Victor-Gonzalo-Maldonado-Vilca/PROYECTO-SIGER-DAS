import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Campo } from '@/componentes/Campo';
import { EstadoClienteBadge } from '@/componentes/ClientesComun';
import { FormularioCliente, VACIO, type Formulario } from '@/componentes/ClientesFormulario';
import { DetalleCliente, HistorialDelCliente } from '@/componentes/ClientesModales';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { TituloSeccion } from '@/componentes/Panel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import type { Cliente, EstadoCliente, HistorialCliente, Usuario } from '../tipos';

/**
 * MOD-05 Clientes (EDU-0020).
 *  - INT-051 / TBL-12: padrón con INP-01 (DNI, RUC o nombre), SEL-01 (estado) y BTN-13 Buscar (CU-CLI-02).
 *  - INT-050 / INT-052: formulario de registro (CU-CLI-01) y edición (CU-CLI-03).
 *  - BTN-05 Ver detalle (solo lectura, RN-CLI-03), BTN-08 Ver historial (CU-CLI-05, INT-055).
 *  - BTN-04 Inhabilitar con confirmación LBL-04 (CU-CLI-04, solo Gerente).
 */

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
      id: 'documento',
      header: 'Documento',
      accessorFn: (c) => c.numeroDocumento ?? '',
      cell: ({ row: { original: c } }) =>
        c.numeroDocumento ? (
          <>
            <span className="text-muted-foreground">{c.tipoDocumento}</span> {c.numeroDocumento}
          </>
        ) : (
          <span className="text-muted-foreground" title="Registrado en el taller sin documento">
            Sin documento
          </span>
        ),
    },
    { id: 'nombre', header: 'Nombres / Razón social', accessorFn: (c) => c.nombre, meta: { clase: 'min-w-48 whitespace-normal' } },
    { id: 'telefono', header: 'Teléfono', accessorFn: (c) => c.telefono ?? '—' },
    { id: 'correo', header: 'Correo', accessorFn: (c) => c.correo ?? '—' },
    { id: 'estado', header: 'Estado', accessorFn: (c) => c.estado, cell: ({ row }) => <EstadoClienteBadge estado={row.original.estado} /> },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: c } }) => (
        <div className="flex justify-end gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => void verDetalle(c)}>
            Ver detalle
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => void verHistorial(c)}>
            Historial
          </Button>
          <Button type="button" variant="ghost" size="sm" disabled={mostrarFormulario} onClick={() => abrirEdicion(c)}>
            Editar
          </Button>
          {esGerente && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className={c.estado === 'ACTIVO' ? 'text-destructive-strong' : undefined}
              onClick={() => {
                setErrorAccion(null);
                setConfirmando({ cliente: c, accion: c.estado === 'ACTIVO' ? 'inhabilitar' : 'reactivar' });
              }}
            >
              {c.estado === 'ACTIVO' ? 'Inhabilitar' : 'Reactivar'}
            </Button>
          )}
        </div>
      ),
    },
  ];

  const textoConfirmar = confirmando?.accion === 'inhabilitar' ? 'Confirmar inhabilitación' : 'Confirmar reactivación';

  return (
    <section className="flex flex-col gap-section">
      <PageHeader
        titulo="Clientes"
        acciones={
          !mostrarFormulario && (
            <Button type="button" onClick={abrirRegistro}>
              Registrar cliente
            </Button>
          )
        }
      />

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}

      {mostrarFormulario && (
        <FormularioCliente
          editando={editando}
          form={form}
          setForm={setForm}
          error={error}
          guardando={guardando}
          guardar={guardar}
          cancelar={cancelar}
        />
      )}

      <section className="flex flex-col gap-3">
        <TituloSeccion>Padrón de clientes</TituloSeccion>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void recargar();
          }}
        >
          <Campo etiqueta="DNI, RUC, nombre o teléfono" className="w-full sm:w-72">
            <Input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </Campo>
          <Campo etiqueta="Estado" className="w-full sm:w-44">
            <NativeSelect value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value as '' | EstadoCliente)}>
              <option value="ACTIVO">Activos</option>
              <option value="INACTIVO">Inactivos</option>
              <option value="">Todos</option>
            </NativeSelect>
          </Campo>
          <Button type="submit" variant="outline">
            Buscar
          </Button>
        </form>
        {errorListado && <Mensaje tono="error">{errorListado}</Mensaje>}
        <DataTable
          columnas={columnas}
          datos={clientes}
          idDeFila={(c) => String(c.id)}
          cargando={!cargado && clientes.length === 0}
          vacio="MSG-103: No se encontraron clientes que coincidan con la búsqueda."
        />
      </section>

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
