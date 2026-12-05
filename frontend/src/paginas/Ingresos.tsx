import { Campo, REJILLA } from '@/componentes/Campo';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { Modal } from '@/componentes/Modal';
import { PageHeader } from '@/componentes/PageHeader';
import { Acciones, SUPERFICIE, TituloSeccion } from '@/componentes/Panel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { DesgloseMecanicos } from '../componentes/DesgloseMecanicos';
import { TotalesIngresos } from '../componentes/TotalesIngresos';
import type { AreaNegocio, Ingreso, Mecanico } from '../tipos';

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
    { id: 'codigo', header: 'Código', accessorFn: (i) => i.codigo },
    { id: 'fecha', header: 'Fecha', accessorFn: (i) => i.fecha, cell: ({ row }) => dia(row.original.fecha) },
    { id: 'area', header: 'Área', accessorFn: (i) => i.area },
    { id: 'monto', header: 'Monto', accessorFn: (i) => i.monto, cell: ({ row }) => `S/ ${row.original.monto.toFixed(2)}`, meta: { numerica: true } },
    { id: 'concepto', header: 'Concepto', accessorFn: (i) => i.concepto, meta: { clase: 'whitespace-normal' } },
    {
      id: 'acciones',
      header: 'Acciones',
      enableSorting: false,
      cell: ({ row: { original: i } }) => (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-destructive-strong"
          onClick={() => {
            limpiarAvisos();
            setMotivo('');
            setAEliminar(i);
          }}
        >
          Eliminar Ingreso
        </Button>
      ),
    },
  ];
  const cancelarEliminacion = () => {
    limpiarAvisos();
    setAEliminar(null);
    void refrescar();
  };

  return (
    <section className="flex flex-col gap-section">
      <PageHeader titulo="Ingresos" />

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {errorLectura && <Mensaje tono="error">{leerErrorApi(errorLectura).mensaje}</Mensaje>}

      <form
        className={SUPERFICIE}
        noValidate
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          setExito(null);
          registrar.mutate(form);
        }}
      >
        <TituloSeccion>Registrar ingreso</TituloSeccion>
        <div className={REJILLA}>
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
        <Acciones>
          <Button
            type="button"
            variant="outline"
            disabled={registrar.isPending}
            onClick={() => {
              limpiarAvisos();
              setForm(vacio());
            }}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={registrar.isPending}>
            {registrar.isPending ? 'Guardando…' : 'Registrar Ingreso'}
          </Button>
        </Acciones>
      </form>

      <section className="flex flex-col gap-3">
        <TituloSeccion>Ingresos registrados</TituloSeccion>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            limpiarAvisos();
            setFiltro(busqueda.trim());
            void refrescar();
          }}
        >
          <Campo etiqueta="Buscar ingreso por código, fecha o área" className="w-full sm:w-80">
            <Input placeholder="Código, fecha o área" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </Campo>
          <Button type="submit" variant="outline">Buscar</Button>
        </form>
        <DataTable
          columnas={columnas}
          datos={ingresos}
          idDeFila={(i) => String(i.id)}
          cargando={lista.isPending}
          vacio={lista.isError ? 'No se pudo cargar el listado.' : 'No hay ingresos para mostrar.'}
        />
      </section>

      <TotalesIngresos areas={areas.data ?? []} />

      <DesgloseMecanicos />

      {aEliminar && (
        <Modal titulo="Eliminar ingreso" alCerrar={cancelarEliminacion} ocupado={eliminar.isPending}>
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              eliminar.mutate(aEliminar.id);
            }}
          >
            <p data-slot="texto" className="text-sm">
              {aEliminar.codigo} — {aEliminar.concepto} (S/ {aEliminar.monto.toFixed(2)})
            </p>
            <p data-slot="texto" className="text-sm">
              ¿Está seguro de que desea eliminar el ingreso seleccionado? Esta acción es permanente e irreversible.
            </p>
            <Campo etiqueta="Motivo de Eliminación">
              <Input
                maxLength={300}
                value={motivo}
                aria-invalid={Boolean(eliminar.error && leerErrorApi(eliminar.error).campo === 'motivo')}
                onChange={(e) => setMotivo(e.target.value)}
              />
            </Campo>
            {eliminar.error && <Mensaje tono="error">{leerErrorApi(eliminar.error).mensaje}</Mensaje>}
            <Acciones>
              <Button type="button" variant="outline" disabled={eliminar.isPending} onClick={cancelarEliminacion}>
                Cancelar
              </Button>
              <Button type="submit" variant="destructive" disabled={eliminar.isPending}>
                {eliminar.isPending ? 'Eliminando…' : 'Confirmar Eliminación'}
              </Button>
            </Acciones>
          </form>
        </Modal>
      )}
    </section>
  );
}
