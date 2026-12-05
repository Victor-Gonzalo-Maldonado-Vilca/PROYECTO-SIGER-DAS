import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Campo, REJILLA } from '@/componentes/Campo';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { Modal } from '@/componentes/Modal';
import { PageHeader } from '@/componentes/PageHeader';
import { Acciones, Ficha, SUPERFICIE, TituloSeccion } from '@/componentes/Panel';
import { ModalEdicion, ROLES, soles, type DetalleEmpleado, type FilaEmpleado } from '@/componentes/PersonalEdicion';
import { Cargando, Sutil } from '@/componentes/PersonalSutil';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { api, leerErrorApi } from '../api/cliente';

// Gestión de Personal: registro (ILA-0027), consulta MOD-08 (ILA-0028), edición MOD-09 (ILA-0029) y baja MOD-10 (ILA-0030).

const VACIO = { nombreCompleto: '', dni: '', direccion: '', telefono: '', cargo: '', sueldo: '', rol: '' };
type Formulario = typeof VACIO;

const CAMPOS: Array<{ clave: Exclude<keyof Formulario, 'rol'>; etiqueta: string; codigo: string; tipo?: string }> = [
  { clave: 'nombreCompleto', etiqueta: 'Nombre completo', codigo: 'INP-49' },
  { clave: 'dni', etiqueta: 'DNI', codigo: 'INP-50' },
  { clave: 'direccion', etiqueta: 'Dirección', codigo: 'INP-51' },
  { clave: 'telefono', etiqueta: 'Teléfono', codigo: 'INP-52' },
  { clave: 'cargo', etiqueta: 'Cargo', codigo: 'INP-53' },
  { clave: 'sueldo', etiqueta: 'Sueldo (S/)', codigo: 'INP-54', tipo: 'number' },
];

export default function Personal() {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState<Formulario>(VACIO);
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

  // BTN-42: MOD-08 en solo lectura.
  const detalle = useQuery({
    queryKey: ['empleados', 'detalle', detalleId],
    queryFn: async () => (await api.get<DetalleEmpleado>(`/empleados/${detalleId}`)).data,
    enabled: detalleId !== null,
    gcTime: 0,
  });

  // BTN-01: pasos 6 a 11; el backend valida y responde MSG-85 a MSG-89.
  const registro = useMutation({
    mutationFn: async (d: Formulario) =>
      (await api.post<{ mensaje: string; codigoEmpleado: string }>('/empleados', d)).data,
    onSuccess: (r) => {
      setExito(`${r.mensaje} Código: ${r.codigoEmpleado}.`);
      setDatos(VACIO);
      return consultas.invalidateQueries({ queryKey: ['empleados'] });
    },
  });
  const guardando = registro.isPending;
  const error = registro.error ? leerErrorApi(registro.error) : null;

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

  const cambiar = (clave: keyof Formulario, valor: string) => setDatos((d) => ({ ...d, [clave]: valor }));

  // BTN-41
  const nuevo = () => {
    setAbierto(true);
    setExito(null);
    setErrorBaja(null);
    registro.reset();
  };

  // BTN-02: descarta los datos sin escribir en la BD.
  const cancelar = () => {
    setAbierto(false);
    setDatos(VACIO);
    registro.reset();
  };

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    setExito(null);
    registro.mutate(datos);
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

  const errorDetalle = detalle.error ? leerErrorApi(detalle.error) : null;
  const vacio =
    criterio === undefined
      ? 'No se encontraron empleados registrados en el sistema. Puede iniciar el registro de un nuevo empleado.'
      : 'No se encontraron empleados que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.';

  const invalido = (campo: string) => error?.campo === campo;

  const columnas: Columna<FilaEmpleado>[] = [
    { id: 'codigo', header: 'Código', accessorFn: (e) => e.codigo },
    { id: 'nombreCompleto', header: 'Nombre completo', accessorFn: (e) => e.nombreCompleto },
    { id: 'dni', header: 'DNI', accessorFn: (e) => e.dni },
    { id: 'cargo', header: 'Cargo', accessorFn: (e) => e.cargo },
    { id: 'rol', header: 'Rol', accessorFn: (e) => ROLES[e.rol] ?? e.rol },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: e } }) => (
        <div className="flex justify-end gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => setDetalleId(e.id)}>
            Ver detalle
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setExito(null);
              setErrorBaja(null);
              setEdicionId(e.id);
            }}
          >
            Editar
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive-strong"
            onClick={() => {
              setExito(null);
              setErrorBaja(null);
              setAEliminar(e);
            }}
          >
            Eliminar
          </Button>
        </div>
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-section">
      <PageHeader
        titulo="Gestión de Personal"
        acciones={
          !abierto && (
            <Button type="button" onClick={nuevo}>
              Nuevo empleado
            </Button>
          )
        }
      />

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {errorBaja && <Mensaje tono="error">{errorBaja}</Mensaje>}

      {abierto && (
        <form className={SUPERFICIE} onSubmit={guardar} noValidate>
          <TituloSeccion>Nuevo empleado</TituloSeccion>
          <div className={REJILLA}>
            {CAMPOS.map((c) => (
              <Campo key={c.clave} etiqueta={<>{c.etiqueta} <Sutil>({c.codigo})</Sutil></>}>
                <Input
                  type={c.tipo ?? 'text'}
                  inputMode={c.clave === 'dni' || c.clave === 'telefono' ? 'numeric' : undefined}
                  min={c.tipo === 'number' ? 0 : undefined}
                  step={c.tipo === 'number' ? '0.01' : undefined}
                  maxLength={c.clave === 'dni' ? 8 : undefined}
                  value={datos[c.clave]}
                  onChange={(e) => cambiar(c.clave, e.target.value)}
                  aria-invalid={invalido(c.clave)}
                  disabled={guardando}
                />
              </Campo>
            ))}
            <Campo etiqueta={<>Rol <Sutil>(SEL-16)</Sutil></>}>
              <NativeSelect
                value={datos.rol}
                onChange={(e) => cambiar('rol', e.target.value)}
                aria-invalid={invalido('rol')}
                disabled={guardando}
              >
                <option value="">Seleccione un rol…</option>
                {Object.entries(ROLES).map(([valor, nombre]) => (
                  <option key={valor} value={valor}>
                    {nombre}
                  </option>
                ))}
              </NativeSelect>
            </Campo>
          </div>

          {error && <Mensaje tono="error">{error.mensaje}</Mensaje>}

          <Acciones>
            <Button type="button" variant="outline" onClick={cancelar} disabled={guardando}>
              Cancelar
            </Button>
            <Button type="submit" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </Button>
          </Acciones>
        </form>
      )}

      <section className="flex flex-col gap-3">
        <TituloSeccion detalle="(TBL-25)">Empleados</TituloSeccion>
        <form className="flex flex-wrap items-end gap-3" onSubmit={buscar}>
          <Campo etiqueta="Buscar empleado" className="w-full sm:w-72">
            <Input
              placeholder="Nombre completo, DNI o cargo"
              aria-label="Buscar empleado (INP-55)"
              maxLength={120}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
          </Campo>
          <Button type="submit" variant="outline">
            Buscar
          </Button>
          <Button type="button" variant="ghost" onClick={limpiarFiltro}>
            Limpiar filtro
          </Button>
        </form>
        {errorLista && <Mensaje tono="error">{errorLista.mensaje}</Mensaje>}
        <DataTable
          columnas={columnas}
          datos={empleados}
          idDeFila={(e) => String(e.id)}
          cargando={lista.isPending}
          vacio={errorLista ? '—' : vacio}
        />
      </section>

      {detalleId !== null && (
        <Modal titulo={<>Detalle del empleado <Sutil>(MOD-08)</Sutil></>} alCerrar={() => setDetalleId(null)} soloLectura>
          {detalle.isPending && <Cargando />}
          {errorDetalle && <Mensaje tono="error">{errorDetalle.mensaje}</Mensaje>}
          {detalle.data && (
            <Ficha
              filas={[
                ['Código', detalle.data.codigo],
                ['Nombre completo', detalle.data.nombreCompleto],
                ['DNI', detalle.data.dni],
                ['Dirección', detalle.data.direccion],
                ['Teléfono', detalle.data.telefono],
                ['Cargo', detalle.data.cargo],
                ['Sueldo', detalle.data.sueldo === null ? 'Sin sueldo vigente' : soles(detalle.data.sueldo)],
                ['Rol asignado', ROLES[detalle.data.rol] ?? detalle.data.rol],
              ]}
            />
          )}
          <Acciones>
            <Button type="button" variant="outline" onClick={() => setDetalleId(null)}>
              Cerrar
            </Button>
          </Acciones>
        </Modal>
      )}

      {/* LBL-17 */}
      <ConfirmDialog
        abierto={aEliminar !== null}
        titulo="Eliminar empleado (MOD-10)"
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
        <ModalEdicion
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
