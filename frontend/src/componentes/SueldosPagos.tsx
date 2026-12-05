import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Campo } from '@/componentes/Campo';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { Sutil } from '@/componentes/PersonalSutil';
import { FormSheet } from '@/componentes/SidePanel';
import { fecha, soles, type OpcionEmpleado } from '@/componentes/SueldosComun';
import { Codigo } from '@/componentes/celdas';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { api, leerErrorApi } from '../api/cliente';

interface FilaPago {
  id: number;
  empleadoId: number;
  codigoEmpleado: string;
  empleado: string;
  monto: number;
  fechaPago: string;
}

interface EmpleadoConSueldo {
  id: number;
  codigo: string;
  nombreCompleto: string;
  sueldo: number;
}

// SEL-26 (empleado) y SEL-14 (período) de ILA-0045; vacío = sin ese filtro.
interface FiltroPagos {
  empleadoId: string;
  desde: string;
  hasta: string;
}

const SIN_FILTRO: FiltroPagos = { empleadoId: '', desde: '', hasta: '' };
const MSG_113 = 'El periodo seleccionado no es válido. La fecha inicial no puede ser posterior a la fecha final.';
const MSG_114 = 'No se encontraron pagos registrados para los criterios seleccionados.';

// INT-048: registro de pago (ILA-0048) e INT-045: historial TBL-34 con filtros (ILA-0045).
export function PagosSueldo({ abierto, alCerrar }: { abierto: boolean; alCerrar: () => void }) {
  const [datos, setDatos] = useState({ empleadoId: '', monto: '', fechaPago: '' });
  const [exito, setExito] = useState<string | null>(null);
  // filtro: lo que el Gerente está eligiendo; aplicado: lo último buscado con BTN-13 (null = sin búsqueda).
  const [filtro, setFiltro] = useState<FiltroPagos>(SIN_FILTRO);
  const [aplicado, setAplicado] = useState<FiltroPagos | null>(null);
  const [errorFiltro, setErrorFiltro] = useState<string | null>(null);
  const consultas = useQueryClient();

  const lista = useQuery({
    queryKey: ['sueldos', 'pagos', 'historial', aplicado],
    queryFn: async () => {
      const params = Object.fromEntries(Object.entries(aplicado ?? {}).filter(([, v]) => v !== ''));
      return (await api.get<FilaPago[]>('/pagos-sueldo', { params })).data;
    },
    // Conserva las filas anteriores mientras llega la nueva búsqueda (sin parpadeo).
    placeholderData: (anteriores) => anteriores,
  });
  // SEL-26 del filtro: todos los empleados, tengan o no sueldo vigente.
  const todos = useQuery({
    queryKey: ['sueldos', 'empleados'],
    queryFn: async () => (await api.get<OpcionEmpleado[]>('/sueldos/empleados')).data,
  });
  // SEL-26: solo empleados con sueldo vigente.
  const empleados = useQuery({
    queryKey: ['sueldos', 'pagos', 'empleados'],
    queryFn: async () => (await api.get<EmpleadoConSueldo[]>('/pagos-sueldo/empleados')).data,
    enabled: abierto,
  });
  const opciones = empleados.data ?? [];
  // LBL-32: sueldo base vigente como referencia (no obliga al monto).
  const referencia = opciones.find((o) => String(o.id) === datos.empleadoId);

  // BTN-01: el backend valida MSG-129, MSG-130 y MSG-131.
  const registro = useMutation({
    mutationFn: async () => (await api.post<{ mensaje: string }>('/pagos-sueldo', datos)).data,
    onSuccess: async (r) => {
      setDatos({ empleadoId: '', monto: '', fechaPago: '' });
      await consultas.invalidateQueries({ queryKey: ['sueldos', 'pagos'] });
      alCerrar();
      setExito(r.mensaje); // MSG-132
    },
  });
  const guardando = registro.isPending;
  const error = registro.error ? leerErrorApi(registro.error) : null;
  const errorLista = lista.error ?? empleados.error ?? todos.error;
  const invalido = (campo: string) => error?.campo === campo;
  const pagos = lista.data ?? [];

  // BTN-13: MSG-113 se valida aquí antes de consultar (el backend lo vuelve a validar).
  const buscar = (e: FormEvent) => {
    e.preventDefault();
    if (filtro.desde && filtro.hasta && filtro.desde > filtro.hasta) {
      setErrorFiltro(MSG_113);
      return;
    }
    setErrorFiltro(null);
    setAplicado({ ...filtro });
  };

  // BTN-16: restaura el listado completo.
  const limpiarFiltros = () => {
    setFiltro(SIN_FILTRO);
    setAplicado(null);
    setErrorFiltro(null);
  };

  // BTN-02
  const cancelar = () => {
    alCerrar();
    setDatos({ empleadoId: '', monto: '', fechaPago: '' });
    registro.reset();
  };

  const columnas: Columna<FilaPago>[] = [
    { id: 'codigo', header: 'Código', accessorFn: (p) => p.codigoEmpleado, cell: ({ row }) => <Codigo>{row.original.codigoEmpleado}</Codigo> },
    { id: 'empleado', header: 'Empleado', accessorFn: (p) => p.empleado },
    { id: 'monto', header: 'Monto', accessorFn: (p) => p.monto, cell: ({ row }) => soles(row.original.monto), meta: { numerica: true } },
    { id: 'fecha', header: 'Fecha de pago', accessorFn: (p) => p.fechaPago, cell: ({ row }) => fecha(row.original.fechaPago) },
  ];

  return (
    <div className="flex flex-col gap-section">
      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {errorLista && <Mensaje tono="error">{leerErrorApi(errorLista).mensaje}</Mensaje>}
      {errorFiltro && <Mensaje tono="error">{errorFiltro}</Mensaje>}

      <DataTable
        columnas={columnas}
        datos={pagos}
        idDeFila={(p) => String(p.id)}
        cargando={lista.isPending}
        vacio={aplicado ? MSG_114 : 'Aún no hay pagos registrados.'}
        IconoVacio={Banknote}
        herramientas={
          <form className="flex flex-wrap items-end gap-2" onSubmit={buscar} noValidate>
            <Campo etiqueta={<>Empleado <Sutil>(SEL-26)</Sutil></>} className="w-full sm:w-64">
              <NativeSelect value={filtro.empleadoId} onChange={(e) => setFiltro((f) => ({ ...f, empleadoId: e.target.value }))}>
                <option value="">{todos.isPending ? 'Cargando…' : 'Todos los empleados'}</option>
                {(todos.data ?? []).map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.codigo} - {o.nombreCompleto}
                  </option>
                ))}
              </NativeSelect>
            </Campo>
            <Campo etiqueta={<>Desde <Sutil>(SEL-14)</Sutil></>} className="w-full sm:w-44">
              <Input
                type="date"
                value={filtro.desde}
                onChange={(e) => setFiltro((f) => ({ ...f, desde: e.target.value }))}
                aria-invalid={!!errorFiltro}
              />
            </Campo>
            <Campo etiqueta={<>Hasta <Sutil>(SEL-14)</Sutil></>} className="w-full sm:w-44">
              <Input
                type="date"
                value={filtro.hasta}
                onChange={(e) => setFiltro((f) => ({ ...f, hasta: e.target.value }))}
                aria-invalid={!!errorFiltro}
              />
            </Campo>
            <Button type="submit" variant="outline" disabled={lista.isFetching}>
              Buscar
            </Button>
            {(aplicado || errorFiltro || filtro !== SIN_FILTRO) && (
              <Button type="button" variant="ghost" onClick={limpiarFiltros}>
                Limpiar filtros
              </Button>
            )}
          </form>
        }
      />

      <FormSheet
        abierto={abierto}
        titulo="Registrar pago de sueldo"
        alCerrar={cancelar}
        alEnviar={() => {
          setExito(null);
          registro.mutate();
        }}
        etiquetaEnviar="Guardar pago"
        ocupado={guardando}
      >
        {empleados.isSuccess && opciones.length === 0 && (
          <Mensaje tono="alerta">No existen empleados con sueldo base vigente registrado. Registre un sueldo base antes de continuar.</Mensaje>
        )}
        <div className="flex flex-col gap-field">
          <Campo
            etiqueta={<>Empleado <Sutil>(SEL-26)</Sutil></>}
            ayuda={
              <>
                Sueldo base vigente <span>(LBL-32)</span>: {referencia ? soles(referencia.sueldo) : '—'}
              </>
            }
          >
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
                </option>
              ))}
            </NativeSelect>
          </Campo>
          <Campo etiqueta={<>Monto del pago (S/) <Sutil>(INP-72)</Sutil></>}>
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
          <Campo etiqueta={<>Fecha del pago <Sutil>(INP-73)</Sutil></>}>
            <Input
              type="date"
              value={datos.fechaPago}
              onChange={(e) => setDatos((d) => ({ ...d, fechaPago: e.target.value }))}
              aria-invalid={invalido('fechaPago')}
              disabled={guardando}
            />
          </Campo>
        </div>
        {error && <Mensaje tono="error">{error.mensaje}</Mensaje>}
      </FormSheet>
    </div>
  );
}
