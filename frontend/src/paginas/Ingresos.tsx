import { BarChart3, Landmark, Plus, Search, Trash2, Users } from 'lucide-react';
import { Campo } from '@/componentes/Campo';
import { Codigo } from '@/componentes/celdas';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { PageTabs } from '@/componentes/PageTabs';
import { RowActions } from '@/componentes/RowActions';
import { FormSheet } from '@/componentes/SidePanel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';

import { api, leerErrorApi } from '../api/cliente';
import { DesgloseMecanicos } from '../componentes/DesgloseMecanicos';
import { TotalesIngresos } from '../componentes/TotalesIngresos';
import type { AreaNegocio, Ingreso, Mecanico } from '../tipos';
import { importe } from '@/lib/formato';

// MOD-09 Ingresos (ILA-0056, ILA-0057, ILA-0059): INT-056, INT-057 e INT-059 en una pantalla.

const hoy = () => new Intl.DateTimeFormat('en-CA').format(new Date());
const vacio = () => ({ areaId: '', empleadoId: '', monto: '', concepto: '', fecha: hoy() });
const dia = (fecha: string) => fecha.split('-').reverse().join('/');

export default function Ingresos() {
  const consultas = useQueryClient();
  const [form, setForm] = useState(vacio);
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('');
  const [exito, setExito] = useState<string | null>(null);
  const [aEliminar, setAEliminar] = useState<Ingreso | null>(null);
  const [motivo, setMotivo] = useState('');
  const [creando, setCreando] = useState(false);
  const [seccion, setSeccion] = useState('registrados');

  const areas = useQuery({
    queryKey: ['ingresos', 'areas'],
    queryFn: async () => (await api.get<AreaNegocio[]>('/ingresos/areas')).data,
  });
  const esTaller = (areas.data ?? []).some((a) => String(a.id) === form.areaId && a.nombre === 'Servicio de Taller');
  const mecanicos = useQuery({
    queryKey: ['ingresos', 'mecanicos'],
    queryFn: async () => (await api.get<Mecanico[]>('/ingresos/mecanicos')).data,
    enabled: esTaller,
  });
  const lista = useQuery({
    queryKey: ['ingresos', 'lista', filtro],
    queryFn: async () => (await api.get<Ingreso[]>('/ingresos', { params: filtro ? { q: filtro } : {} })).data,
  });
  const refrescar = () => consultas.invalidateQueries({ queryKey: ['ingresos'] });

  const registrar = useMutation({
    mutationFn: async (datos: typeof form) => (await api.post<{ mensaje: string }>('/ingresos', datos)).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // MSG-133
      setForm(vacio());
      setCreando(false);
      return refrescar();
    },
  });
  const eliminar = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ mensaje: string }>(`/ingresos/${id}`, { data: { motivo } })).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // MSG-134
      setAEliminar(null);
      return refrescar();
    },
  });

  const limpiarAvisos = () => {
    setExito(null);
    registrar.reset();
    eliminar.reset();
  };

  const errorRegistro = registrar.error ? leerErrorApi(registrar.error) : null;
  const errorLectura = lista.error ?? areas.error ?? mecanicos.error;
  const ingresos = lista.data ?? [];
  const control = (campo: keyof typeof form) => ({
    value: form[campo],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [campo]: e.target.value }),
    'aria-invalid': errorRegistro?.campo === campo,
  });

  const columnas: Columna<Ingreso>[] = [
    { id: 'codigo', header: 'Código', accessorFn: (i) => i.codigo, cell: ({ row }) => <Codigo>{row.original.codigo}</Codigo> },
    { id: 'fecha', header: 'Fecha', accessorFn: (i) => i.fecha, cell: ({ row }) => dia(row.original.fecha) },
    { id: 'area', header: 'Área', accessorFn: (i) => i.area },
    { id: 'monto', header: 'Monto', accessorFn: (i) => i.monto, cell: ({ row }) => `S/ ${importe(row.original.monto)}`, meta: { numerica: true } },
    { id: 'concepto', header: 'Concepto', accessorFn: (i) => i.concepto, meta: { clase: 'whitespace-normal' } },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: i } }) => (
        <RowActions
          etiqueta={i.codigo}
          acciones={[
            {
              etiqueta: 'Eliminar Ingreso',
              Icono: Trash2,
              destructiva: true,
              alSeleccionar: () => {
                limpiarAvisos();
                setMotivo('');
                setAEliminar(i);
              },
            },
          ]}
        />
      ),
    },
  ];
  const cancelarEliminacion = () => {
    limpiarAvisos();
    setAEliminar(null);
    void refrescar();
  };

  const cerrarFormulario = () => {
    limpiarAvisos();
    setForm(vacio());
    setCreando(false);
  };

  return (
    <section className="flex flex-col gap-section">
      <PageHeader
        titulo="Ingresos"
        acciones={
          <Button
            type="button"
            onClick={() => {
              limpiarAvisos();
              setCreando(true);
            }}
          >
            <Plus data-icon="inline-start" aria-hidden="true" />
            Registrar Ingreso
          </Button>
        }
      />

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {errorLectura && <Mensaje tono="error">{leerErrorApi(errorLectura).mensaje}</Mensaje>}

      {/* Las secciones con resultado propio quedan montadas: cambiar de pestaña no borra el cálculo. */}
      <PageTabs
        etiqueta="Secciones de ingresos"
        pestanas={[
          { valor: 'registrados', etiqueta: 'Ingresos registrados', Icono: Landmark },
          { valor: 'totales', etiqueta: 'Totales por área', Icono: BarChart3 },
          { valor: 'mecanicos', etiqueta: 'Desglose por mecánico', Icono: Users },
        ]}
        valor={seccion}
        alCambiar={setSeccion}
      >
        {seccion === 'registrados' && (
          <DataTable
            columnas={columnas}
            datos={ingresos}
            idDeFila={(i) => String(i.id)}
            cargando={lista.isPending}
            IconoVacio={Landmark}
            vacio={lista.isError ? 'No se pudo cargar el listado.' : 'No hay ingresos para mostrar.'}
            accionVacia={
              !lista.isError && (
                <Button type="button" variant="outline" size="sm" onClick={() => setCreando(true)}>
                  Registrar Ingreso
                </Button>
              )
            }
            herramientas={
              <form
                className="flex w-full gap-2 sm:w-auto"
                onSubmit={(e) => {
                  e.preventDefault();
                  limpiarAvisos();
                  setFiltro(busqueda.trim());
                  void refrescar();
                }}
              >
                <Input
                  aria-label="Buscar ingreso por código, fecha o área"
                  placeholder="Código, fecha o área"
                  className="sm:w-72"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
                <Button type="submit" variant="outline">
                  <Search data-icon="inline-start" aria-hidden="true" />
                  Buscar
                </Button>
              </form>
            }
          />
        )}
        <div hidden={seccion !== 'totales'}><TotalesIngresos areas={areas.data ?? []} /></div>
        <div hidden={seccion !== 'mecanicos'}><DesgloseMecanicos /></div>
      </PageTabs>

      <FormSheet
        abierto={creando}
        titulo="Registrar ingreso"
        alCerrar={cerrarFormulario}
        alEnviar={(e: FormEvent) => {
          e.preventDefault();
          setExito(null);
          registrar.mutate(form);
        }}
        etiquetaEnviar="Registrar Ingreso"
        ocupado={registrar.isPending}
        ancho="md"
      >
        <div className="flex flex-col gap-field">
          <Campo etiqueta="Área de Negocio">
            <NativeSelect
              {...control('areaId')}
              // El mecánico elegido no se arrastra a otra área.
              onChange={(e) => setForm({ ...form, areaId: e.target.value, empleadoId: '' })}
            >
              <option value="">Seleccione un área…</option>
              {(areas.data ?? []).map((a) => (
                <option key={a.id} value={a.id} disabled={!a.habilitada}>
                  {a.habilitada ? a.nombre : `${a.nombre} (aún no disponible)`}
                </option>
              ))}
            </NativeSelect>
          </Campo>
          <Campo etiqueta="Mecánico responsable">
            <NativeSelect {...control('empleadoId')} disabled={!esTaller}>
              <option value="">{esTaller ? 'Seleccione un mecánico…' : 'Solo para Servicio de Taller'}</option>
              {(mecanicos.data ?? []).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nombre}
                </option>
              ))}
            </NativeSelect>
          </Campo>
          <Campo etiqueta="Monto (S/)">
            <Input inputMode="decimal" {...control('monto')} />
          </Campo>
          <Campo etiqueta="Concepto">
            <Input maxLength={200} {...control('concepto')} />
          </Campo>
          <Campo etiqueta="Fecha de Registro">
            <Input type="date" max={hoy()} {...control('fecha')} />
          </Campo>
        </div>
        {esTaller && mecanicos.data?.length === 0 && (
          <Mensaje tono="error">No existen mecánicos activos disponibles para asociar al ingreso.</Mensaje>
        )}
        {errorRegistro && <Mensaje tono="error">{errorRegistro.mensaje}</Mensaje>}
      </FormSheet>

      <ConfirmDialog
        abierto={aEliminar !== null}
        titulo="Eliminar ingreso"
        descripcion={
          aEliminar && (
            <>
              <span className="block">
                {aEliminar.codigo}, {aEliminar.concepto} (S/ {importe(aEliminar.monto)})
              </span>
              <span className="block">¿Está seguro de que desea eliminar el ingreso seleccionado? Esta acción es permanente e irreversible.</span>
            </>
          )
        }
        textoConfirmar="Confirmar Eliminación"
        textoOcupado="Eliminando…"
        ocupado={eliminar.isPending}
        destructivo
        alConfirmar={() => aEliminar && eliminar.mutate(aEliminar.id)}
        alCancelar={cancelarEliminacion}
      >
        <Campo etiqueta="Motivo de Eliminación">
          <Input
            maxLength={300}
            value={motivo}
            aria-invalid={Boolean(eliminar.error && leerErrorApi(eliminar.error).campo === 'motivo')}
            onChange={(e) => setMotivo(e.target.value)}
          />
        </Campo>
        {eliminar.error && <Mensaje tono="error">{leerErrorApi(eliminar.error).mensaje}</Mensaje>}
      </ConfirmDialog>
    </section>
  );
}
