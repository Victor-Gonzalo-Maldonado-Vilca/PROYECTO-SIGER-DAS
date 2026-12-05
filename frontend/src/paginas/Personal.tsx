import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { Ficha } from '@/componentes/Panel';
import { BusquedaServidor } from '@/componentes/PersonalBusqueda';
import { DetalleEmpleadoPanel } from '@/componentes/PersonalDetalle';
import { EdicionEmpleado, ROLES, type FilaEmpleado } from '@/componentes/PersonalEdicion';
import { PersonalNuevo } from '@/componentes/PersonalNuevo';
import { RowActions } from '@/componentes/RowActions';
import { Codigo, DosLineas } from '@/componentes/celdas';
import { Button } from '@/componentes/ui/button';
import { api, leerErrorApi } from '../api/cliente';

// Gestión de Personal: registro (ILA-0027), consulta MOD-08 (ILA-0028), edición MOD-09 (ILA-0029) y baja MOD-10 (ILA-0030).

export default function Personal() {
  const [abierto, setAbierto] = useState(false);
  const [exito, setExito] = useState<string | null>(null);
  // INP-55: texto escrito; criterio es el que se aplicó con BTN-13 (undefined = todos).
  const [texto, setTexto] = useState('');
  const [criterio, setCriterio] = useState<string | undefined>(undefined);
  const [detalleId, setDetalleId] = useState<number | null>(null);
  const [edicionId, setEdicionId] = useState<number | null>(null);
  const [aEliminar, setAEliminar] = useState<FilaEmpleado | null>(null);
  const [errorBaja, setErrorBaja] = useState<string | null>(null);
  const consultas = useQueryClient();

  const lista = useQuery({
    queryKey: ['empleados', 'lista', criterio],
    queryFn: async () =>
      (await api.get<FilaEmpleado[]>('/empleados', { params: criterio === undefined ? {} : { q: criterio } })).data,
  });

  // BTN-45: el backend verifica referencias (RN-PER-05) antes del DELETE.
  const baja = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ mensaje: string }>(`/empleados/${id}`)).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // paso 10: MSG-93
      return consultas.invalidateQueries({ queryKey: ['empleados'] });
    },
    // ESP-0030 paso 4: con referencias, se cierra MOD-10 y se informa.
    onError: (e) => {
      const fallo = leerErrorApi(e);
      setErrorBaja(fallo.mensaje);
      return consultas.invalidateQueries({ queryKey: ['empleados'] });
    },
    onSettled: () => setAEliminar(null),
  });
  const errorLista = lista.error ? leerErrorApi(lista.error) : null;
  const empleados = lista.data ?? [];

  // BTN-41
  const nuevo = () => {
    setAbierto(true);
    setExito(null);
    setErrorBaja(null);
  };

  const editar = (id: number) => {
    setExito(null);
    setErrorBaja(null);
    setEdicionId(id);
  };

  const pedirBaja = (e: FilaEmpleado) => {
    setExito(null);
    setErrorBaja(null);
    setAEliminar(e);
  };

  // BTN-13: el backend responde MSG-91 si el criterio está vacío.
  const buscar = (e: FormEvent) => {
    e.preventDefault();
    setCriterio(texto);
  };

  // BTN-16
  const limpiarFiltro = () => {
    setTexto('');
    setCriterio(undefined);
  };

  const vacio =
    criterio === undefined
      ? 'No se encontraron empleados registrados en el sistema. Puede iniciar el registro de un nuevo empleado.'
      : 'No se encontraron empleados que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.';

  const columnas: Columna<FilaEmpleado>[] = [
    { id: 'codigo', header: 'Código', accessorFn: (e) => e.codigo, cell: ({ row }) => <Codigo>{row.original.codigo}</Codigo> },
    {
      id: 'nombreCompleto',
      header: 'Nombre completo',
      accessorFn: (e) => e.nombreCompleto,
      cell: ({ row: { original: e } }) => <DosLineas principal={e.nombreCompleto} secundario={e.cargo} />,
    },
    { id: 'dni', header: 'DNI', accessorFn: (e) => e.dni, cell: ({ row }) => <Codigo>{row.original.dni}</Codigo> },
    { id: 'rol', header: 'Rol', accessorFn: (e) => ROLES[e.rol] ?? e.rol },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: e } }) => (
        <RowActions
          etiqueta={e.nombreCompleto}
          acciones={[
            { etiqueta: 'Ver detalle', Icono: Eye, alSeleccionar: () => setDetalleId(e.id) },
            { etiqueta: 'Editar', Icono: Pencil, alSeleccionar: () => editar(e.id) },
            { etiqueta: 'Eliminar', Icono: Trash2, destructiva: true, alSeleccionar: () => pedirBaja(e) },
          ]}
        />
      ),
    },
  ];

  const botonNuevo = (
    <Button type="button" onClick={nuevo}>
      <Plus data-icon="inline-start" />
      Nuevo empleado
    </Button>
  );

  return (
    <section className="flex flex-col gap-section">
      <PageHeader titulo="Gestión de Personal" acciones={botonNuevo} />

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {errorBaja && <Mensaje tono="error">{errorBaja}</Mensaje>}
      {errorLista && <Mensaje tono="error">{errorLista.mensaje}</Mensaje>}

      <DataTable
        columnas={columnas}
        datos={empleados}
        idDeFila={(e) => String(e.id)}
        cargando={lista.isPending}
        vacio={errorLista ? '—' : vacio}
        IconoVacio={Users}
        accionVacia={criterio === undefined && !errorLista ? botonNuevo : undefined}
        alAbrirFila={(e) => setDetalleId(e.id)}
        herramientas={
          <BusquedaServidor
            etiqueta={"Buscar empleado" /* INP-55 */}
            placeholder="Nombre completo, DNI o cargo"
            texto={texto}
            alCambiar={setTexto}
            alBuscar={buscar}
            alLimpiar={limpiarFiltro}
            hayFiltro={texto !== '' || criterio !== undefined}
          />
        }
      />

      <PersonalNuevo
        abierto={abierto}
        alCerrar={() => setAbierto(false)}
        alGuardar={(mensaje) => {
          setAbierto(false);
          setExito(mensaje);
        }}
      />

      {detalleId !== null && <DetalleEmpleadoPanel empleadoId={detalleId} alCerrar={() => setDetalleId(null)} />}

      {/* LBL-17 */}
      <ConfirmDialog
        abierto={aEliminar !== null}
        titulo={"Eliminar empleado" /* MOD-10 */}
        descripcion={
          aEliminar && (
            <>
              ¿Está seguro de que desea eliminar el registro del empleado {aEliminar.nombreCompleto} con DNI {aEliminar.dni}?
              Esta acción es permanente e irreversible. El registro eliminado no podrá recuperarse y deberá ser creado
              nuevamente si se requiere en el futuro.
            </>
          )
        }
        textoConfirmar="Confirmar eliminación"
        textoOcupado="Eliminando…"
        ocupado={baja.isPending}
        destructivo
        alConfirmar={() => aEliminar && baja.mutate(aEliminar.id)}
        alCancelar={() => setAEliminar(null)}
      >
        {aEliminar && (
          <Ficha
            filas={[
              ['Nombre completo', aEliminar.nombreCompleto],
              ['DNI', aEliminar.dni],
            ]}
          />
        )}
      </ConfirmDialog>

      {edicionId !== null && (
        <EdicionEmpleado
          empleadoId={edicionId}
          alCerrar={() => setEdicionId(null)}
          alGuardar={(mensaje) => {
            setEdicionId(null);
            setExito(mensaje); // paso 14: MSG-92
          }}
        />
      )}
    </section>
  );
}
