import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Campo, REJILLA } from '@/componentes/Campo';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { Modal } from '@/componentes/Modal';
import { Acciones, Ficha, SUPERFICIE, TituloSeccion } from '@/componentes/Panel';
import { Sutil } from '@/componentes/PersonalSutil';
import { fecha, soles, type OpcionEmpleado } from '@/componentes/SueldosComun';
import { Button } from '@/componentes/ui/button';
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
export function SueldosBase() {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState(VACIO);
  const [exito, setExito] = useState<string | null>(null);
  const [enEdicion, setEnEdicion] = useState<FilaSueldo | null>(null);
  const [aEliminar, setAEliminar] = useState<FilaSueldo | null>(null);
  // MSG-115 y MSG-127: se muestran fuera del modal, que ya se cerró.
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
    onSuccess: (r) => {
      setExito(r.mensaje); // MSG-125
      setDatos(VACIO);
      return consultas.invalidateQueries({ queryKey: ['sueldos'] });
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

  // BTN-98
  const nuevo = () => {
    setAbierto(true);
    setExito(null);
    setErrorEdicion(null);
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

  // BTN-02: descarta los datos sin escribir en la BD.
  const cancelar = () => {
    setAbierto(false);
    setDatos(VACIO);
    registro.reset();
  };

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    setExito(null);
    registro.mutate();
  };

  const columnas: Columna<FilaSueldo>[] = [
    { id: 'codigo', header: 'Código', accessorFn: (s) => s.codigoEmpleado },
    { id: 'empleado', header: 'Empleado', accessorFn: (s) => s.empleado },
    { id: 'monto', header: 'Monto', accessorFn: (s) => s.monto, cell: ({ row }) => soles(row.original.monto), meta: { numerica: true } },
    { id: 'fecha', header: 'Fecha de vigencia', accessorFn: (s) => s.fechaVigencia, cell: ({ row }) => fecha(row.original.fechaVigencia) },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: s } }) => (
        <div className="flex justify-end gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => editar(s)}>
            Editar
          </Button>
          <Button type="button" variant="ghost" size="sm" className="text-destructive-strong" onClick={() => pedirBaja(s)}>
            Eliminar
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-section">
      {!abierto && (
        <Button type="button" className="self-start" onClick={nuevo}>
          Nuevo sueldo
        </Button>
      )}

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {errorEdicion && <Mensaje tono="error">{errorEdicion}</Mensaje>}
      {errorLista && <Mensaje tono="error">{leerErrorApi(errorLista).mensaje}</Mensaje>}

      {abierto && (
        <form className={SUPERFICIE} onSubmit={guardar} noValidate>
          <TituloSeccion>Nuevo sueldo base</TituloSeccion>
          {empleados.isSuccess && opciones.length === 0 && (
            <Mensaje tono="alerta">
              No existen empleados activos registrados. Registre al menos un empleado antes de asignar sueldos.
            </Mensaje>
          )}
          <div className={REJILLA}>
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
                    {o.codigo} · {o.nombreCompleto}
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
        <TituloSeccion detalle="(TBL-33)">Sueldos base por empleado</TituloSeccion>
        <DataTable
          columnas={columnas}
          datos={sueldos}
          idDeFila={(s) => String(s.id)}
          cargando={lista.isPending}
          vacio="Aún no hay sueldos base registrados."
        />
      </section>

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
              ['Empleado', `${aEliminar.codigoEmpleado} · ${aEliminar.empleado}`],
              ['Monto', soles(aEliminar.monto)],
              ['Fecha de vigencia', fecha(aEliminar.fechaVigencia)],
            ]}
          />
        )}
      </ConfirmDialog>

      {enEdicion && (
        <ModalEdicionSueldo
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
function ModalEdicionSueldo(props: {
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

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    edicion.mutate();
  };

  // BTN-02: cierra sin escribir.
  const cerrar = () => !guardando && props.alCerrar();

  return (
    <Modal titulo={<>Editar sueldo base <Sutil>(MOD-20)</Sutil></>} alCerrar={cerrar} ocupado={guardando}>
      <form className="flex flex-col gap-4" onSubmit={guardar} noValidate>
        <div className="grid items-start gap-field sm:grid-cols-2">
          <Campo className="sm:col-span-2" etiqueta={<>Empleado <Sutil>(SEL-26)</Sutil></>}>
            <Input value={`${sueldo.codigoEmpleado} · ${sueldo.empleado}`} disabled />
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

        <Acciones>
          <Button type="button" variant="outline" onClick={cerrar} disabled={guardando}>
            Cancelar
          </Button>
          <Button type="submit" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </Button>
        </Acciones>
      </form>
    </Modal>
  );
}
