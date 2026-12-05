import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Trash2, Wallet } from 'lucide-react';
import { useState } from 'react';
import { Campo } from '@/componentes/Campo';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { Ficha } from '@/componentes/Panel';
import { Sutil } from '@/componentes/PersonalSutil';
import { RowActions } from '@/componentes/RowActions';
import { FormSheet } from '@/componentes/SidePanel';
import { fecha, soles, type OpcionEmpleado } from '@/componentes/SueldosComun';
import { Codigo } from '@/componentes/celdas';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { api, leerErrorApi } from '../api/cliente';

interface FilaSueldo {
  id: number;
  empleadoId: number;
  codigoEmpleado: string;
  empleado: string;
  monto: number;
  fechaVigencia: string;
}

const VACIO = { empleadoId: '', monto: '', fechaVigencia: '' };

// INT-044: TBL-33 y registro de sueldo base (ILA-0044); BTN-03 abre MOD-20 (ILA-0046) y BTN-04 abre MOD-21 (ILA-0047).
export function SueldosBase({ abierto, alCerrar }: { abierto: boolean; alCerrar: () => void }) {
  const [datos, setDatos] = useState(VACIO);
  const [exito, setExito] = useState<string | null>(null);
  const [enEdicion, setEnEdicion] = useState<FilaSueldo | null>(null);
  const [aEliminar, setAEliminar] = useState<FilaSueldo | null>(null);
  // MSG-115 y MSG-127: se muestran fuera del panel, que ya se cerró.
  const [errorEdicion, setErrorEdicion] = useState<string | null>(null);
  const consultas = useQueryClient();

  const lista = useQuery({
    queryKey: ['sueldos', 'lista'],
    queryFn: async () => (await api.get<FilaSueldo[]>('/sueldos')).data,
  });
  // SEL-26: se carga al abrir el formulario (BTN-98).
  const empleados = useQuery({
    queryKey: ['sueldos', 'empleados'],
    queryFn: async () => (await api.get<OpcionEmpleado[]>('/sueldos/empleados')).data,
    enabled: abierto,
  });

  // BTN-01: el backend valida MSG-122, MSG-123 y MSG-124.
  const registro = useMutation({
    mutationFn: async () => (await api.post<{ mensaje: string }>('/sueldos', datos)).data,
    onSuccess: async (r) => {
      setDatos(VACIO);
      await consultas.invalidateQueries({ queryKey: ['sueldos'] });
      alCerrar();
      setExito(r.mensaje); // MSG-125
    },
  });
  // BTN-20: el backend responde MSG-128 o MSG-127; en ambos casos se cierra MOD-21 y se refresca TBL-33.
  const baja = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ mensaje: string }>(`/sueldos/${id}`)).data,
    onSuccess: (r) => setExito(r.mensaje),
    onError: (e) => setErrorEdicion(leerErrorApi(e).mensaje),
    onSettled: () => {
      setAEliminar(null);
      return consultas.invalidateQueries({ queryKey: ['sueldos'] });
    },
  });

  const guardando = registro.isPending;
  const error = registro.error ? leerErrorApi(registro.error) : null;
  const errorLista = lista.error ?? empleados.error;
  const invalido = (campo: string) => error?.campo === campo;
  const sueldos = lista.data ?? [];
  const opciones = empleados.data ?? [];

  // BTN-02: descarta los datos sin escribir en la BD.
  const cancelar = () => {
    alCerrar();
    setDatos(VACIO);
    registro.reset();
  };

  // BTN-03
  const editar = (s: FilaSueldo) => {
    setExito(null);
    setErrorEdicion(null);
    setEnEdicion(s);
  };

  // BTN-04
  const pedirBaja = (s: FilaSueldo) => {
    setExito(null);
    setErrorEdicion(null);
    setAEliminar(s);
  };

  const columnas: Columna<FilaSueldo>[] = [
    { id: 'codigo', header: 'Código', accessorFn: (s) => s.codigoEmpleado, cell: ({ row }) => <Codigo>{row.original.codigoEmpleado}</Codigo> },
    { id: 'empleado', header: 'Empleado', accessorFn: (s) => s.empleado },
    { id: 'monto', header: 'Monto', accessorFn: (s) => s.monto, cell: ({ row }) => soles(row.original.monto), meta: { numerica: true } },
    { id: 'fecha', header: 'Fecha de vigencia', accessorFn: (s) => s.fechaVigencia, cell: ({ row }) => fecha(row.original.fechaVigencia) },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: s } }) => (
        <RowActions
          etiqueta={s.empleado}
          acciones={[
            { etiqueta: 'Editar', Icono: Pencil, alSeleccionar: () => editar(s) },
            { etiqueta: 'Eliminar', Icono: Trash2, destructiva: true, alSeleccionar: () => pedirBaja(s) },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-section">
      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {errorEdicion && <Mensaje tono="error">{errorEdicion}</Mensaje>}
      {errorLista && <Mensaje tono="error">{leerErrorApi(errorLista).mensaje}</Mensaje>}

      <DataTable
        columnas={columnas}
        datos={sueldos}
        idDeFila={(s) => String(s.id)}
        cargando={lista.isPending}
        vacio="Aún no hay sueldos base registrados."
        IconoVacio={Wallet}
        buscar="Buscar empleado"
      />

      <FormSheet
        abierto={abierto}
        titulo="Nuevo sueldo base"
        alCerrar={cancelar}
        alEnviar={() => {
          setExito(null);
          setErrorEdicion(null);
          registro.mutate();
        }}
        etiquetaEnviar="Guardar sueldo"
        ocupado={guardando}
      >
        {empleados.isSuccess && opciones.length === 0 && (
          <Mensaje tono="alerta">No existen empleados activos registrados. Registre al menos un empleado antes de asignar sueldos.</Mensaje>
        )}
        <div className="flex flex-col gap-field">
          <Campo etiqueta={<>Empleado <Sutil>(SEL-26)</Sutil></>}>
            <NativeSelect
              value={datos.empleadoId}
              onChange={(e) => setDatos((d) => ({ ...d, empleadoId: e.target.value }))}
              aria-invalid={invalido('empleadoId')}
              disabled={guardando}
            >
              <option value="">{empleados.isPending ? 'Cargando…' : 'Seleccione un empleado…'}</option>
              {opciones.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.codigo} - {o.nombreCompleto}
                  {o.tieneSueldoVigente ? ' (ya tiene sueldo vigente)' : ''}
                </option>
              ))}
            </NativeSelect>
          </Campo>
          <Campo etiqueta={<>Monto (S/) <Sutil>(INP-54)</Sutil></>}>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={datos.monto}
              onChange={(e) => setDatos((d) => ({ ...d, monto: e.target.value }))}
              aria-invalid={invalido('monto')}
              disabled={guardando}
            />
          </Campo>
          <Campo etiqueta={<>Fecha de vigencia <Sutil>(INP-71)</Sutil></>}>
            <Input
              type="date"
              value={datos.fechaVigencia}
              onChange={(e) => setDatos((d) => ({ ...d, fechaVigencia: e.target.value }))}
              aria-invalid={invalido('fechaVigencia')}
              disabled={guardando}
            />
          </Campo>
        </div>
        {error && <Mensaje tono="error">{error.mensaje}</Mensaje>}
      </FormSheet>

      <ConfirmDialog
        abierto={aEliminar !== null}
        titulo="Eliminar sueldo base (MOD-21)"
        descripcion="¿Está seguro de eliminar el registro de sueldo de este empleado? Esta acción no se puede deshacer."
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
              ['Empleado', `${aEliminar.codigoEmpleado} - ${aEliminar.empleado}`],
              ['Monto', soles(aEliminar.monto)],
              ['Fecha de vigencia', fecha(aEliminar.fechaVigencia)],
            ]}
          />
        )}
      </ConfirmDialog>

      {enEdicion && (
        <EdicionSueldo
          sueldo={enEdicion}
          alCerrar={() => setEnEdicion(null)}
          alTerminar={(r) => {
            setEnEdicion(null);
            if (r.ok) setExito(r.mensaje); // MSG-116
            else setErrorEdicion(r.mensaje); // MSG-115
          }}
        />
      )}
    </div>
  );
}

// MOD-20 (ILA-0046): SEL-26 en solo lectura; monto (INP-54) y fecha de vigencia (INP-71) editables.
function EdicionSueldo(props: {
  sueldo: FilaSueldo;
  alCerrar: () => void;
  alTerminar: (r: { ok: boolean; mensaje: string }) => void;
}) {
  const { sueldo } = props;
  const [datos, setDatos] = useState({ monto: String(sueldo.monto), fechaVigencia: sueldo.fechaVigencia });
  const consultas = useQueryClient();

  // BTN-01: el backend valida MSG-122, MSG-123 y MSG-115.
  const edicion = useMutation({
    mutationFn: async () => (await api.put<{ mensaje: string }>(`/sueldos/${sueldo.id}`, datos)).data,
    onSuccess: async (r) => {
      await consultas.invalidateQueries({ queryKey: ['sueldos'] });
      props.alTerminar({ ok: true, mensaje: r.mensaje });
    },
    onError: async (e) => {
      const error = leerErrorApi(e);
      if (error.codigo !== 'MSG-115') return;
      // Paso 6: cierra MOD-20 y refresca TBL-33.
      await consultas.invalidateQueries({ queryKey: ['sueldos'] });
      props.alTerminar({ ok: false, mensaje: error.mensaje });
    },
  });
  const guardando = edicion.isPending;
  const error = edicion.error ? leerErrorApi(edicion.error) : null;
  const invalido = (campo: string) => error?.campo === campo;

  return (
    <FormSheet
      abierto
      titulo="Editar sueldo base"
      descripcion={sueldo.empleado}
      alCerrar={props.alCerrar}
      alEnviar={() => edicion.mutate()}
      etiquetaEnviar="Guardar cambios"
      ocupado={guardando}
    >
      <div className="flex flex-col gap-field">
        <Campo etiqueta={<>Empleado <Sutil>(SEL-26)</Sutil></>}>
          <Input value={`${sueldo.codigoEmpleado} - ${sueldo.empleado}`} disabled />
        </Campo>
        <Campo etiqueta={<>Monto (S/) <Sutil>(INP-54)</Sutil></>}>
          <Input
            type="number"
            min={0}
            step="0.01"
            value={datos.monto}
            onChange={(e) => setDatos((d) => ({ ...d, monto: e.target.value }))}
            aria-invalid={invalido('monto')}
            disabled={guardando}
          />
        </Campo>
        <Campo etiqueta={<>Fecha de vigencia <Sutil>(INP-71)</Sutil></>}>
          <Input
            type="date"
            value={datos.fechaVigencia}
            onChange={(e) => setDatos((d) => ({ ...d, fechaVigencia: e.target.value }))}
            aria-invalid={invalido('fechaVigencia')}
            disabled={guardando}
          />
        </Campo>
      </div>

      {error && error.codigo !== 'MSG-115' && <Mensaje tono="error">{error.mensaje}</Mensaje>}
    </FormSheet>
  );
}
