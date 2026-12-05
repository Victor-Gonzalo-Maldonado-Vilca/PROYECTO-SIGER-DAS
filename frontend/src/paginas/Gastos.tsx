import { Campo } from '@/componentes/Campo';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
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
import { CamposGasto, type FormularioGasto } from '../componentes/CamposGasto';
import { UtilidadPeriodo } from '../componentes/UtilidadPeriodo';
import type { AreaNegocio, CategoriaGasto, Gasto } from '../tipos';

// MOD-09 Gastos operativos (ILA-0039 a ILA-0042): INT-039 a INT-042 en una pantalla.

const VACIO: FormularioGasto = { concepto: '', monto: '', fecha: '', categoriaId: '', areaId: '' };
const SIN_FILTRO = { categoriaId: '', desde: '', hasta: '' };

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const dia = (fecha: string) => fecha.split('-').reverse().join('/');

interface Edicion {
  id: number;
  version: number;
  form: FormularioGasto;
}

export default function Gastos() {
  const consultas = useQueryClient();
  const [criterios, setCriterios] = useState(SIN_FILTRO);
  const [filtro, setFiltro] = useState(SIN_FILTRO);
  const [exito, setExito] = useState<string | null>(null);
  const [registro, setRegistro] = useState<FormularioGasto | null>(null);
  const [edicion, setEdicion] = useState<Edicion | null>(null);
  const [aEliminar, setAEliminar] = useState<Gasto | null>(null);

  const lista = useQuery({
    queryKey: ['gastos', 'lista', filtro],
    queryFn: async () => (await api.get<Gasto[]>('/gastos', { params: filtro })).data,
  });
  const categorias = useQuery({
    queryKey: ['gastos', 'categorias'],
    queryFn: async () => (await api.get<CategoriaGasto[]>('/gastos/categorias')).data,
  });
  const areas = useQuery({
    queryKey: ['ingresos', 'areas'],
    queryFn: async () => (await api.get<AreaNegocio[]>('/ingresos/areas')).data,
  });
  const refrescar = () => consultas.invalidateQueries({ queryKey: ['gastos'] });

  const registrar = useMutation({
    mutationFn: async (datos: FormularioGasto) => (await api.post<{ mensaje: string }>('/gastos', datos)).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // LBL-01
      setRegistro(null);
      return refrescar();
    },
  });
  const actualizar = useMutation({
    mutationFn: async ({ id, version, form }: Edicion) =>
      (await api.put<{ mensaje: string }>(`/gastos/${id}`, { ...form, version })).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // MSG-116
      setEdicion(null);
      return refrescar();
    },
    // MSG-115: el gasto ya no existe, se cierra MOD-18 y se recarga TBL-32.
    onError: (e) => {
      if (leerErrorApi(e).codigo !== 'MSG-115') return;
      setEdicion(null);
      return refrescar();
    },
  });
  // BTN-03: lectura fresca antes de abrir MOD-18.
  const abrirEdicion = useMutation({
    mutationFn: async (id: number) => (await api.get<Gasto>(`/gastos/${id}`)).data,
    onSuccess: (g) =>
      setEdicion({
        id: g.id,
        version: g.version,
        form: {
          concepto: g.concepto, monto: g.monto.toFixed(2), fecha: g.fecha, categoriaId: String(g.categoriaId),
          areaId: g.areaId ? String(g.areaId) : '',
        },
      }),
  });
  const eliminar = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ mensaje: string }>(`/gastos/${id}`)).data,
    onSuccess: (r) => setExito(r.mensaje), // MSG-119
    onSettled: () => {
      setAEliminar(null);
      return refrescar();
    },
  });

  const limpiarAvisos = () => {
    setExito(null);
    registrar.reset();
    actualizar.reset();
    abrirEdicion.reset();
    eliminar.reset();
  };
  const abrir = (accion: () => void) => () => {
    limpiarAvisos();
    accion();
  };

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    limpiarAvisos();
    setFiltro(criterios);
    void refrescar();
  };

  const errorRegistro = registrar.error ? leerErrorApi(registrar.error) : null;
  const errorEdicion = actualizar.error ? leerErrorApi(actualizar.error) : null;
  // MSG-115 y MSG-118 se muestran sobre el listado porque el modal ya se cerró.
  const errorPagina =
    lista.error ??
    categorias.error ??
    areas.error ??
    abrirEdicion.error ??
    eliminar.error ??
    (errorEdicion?.codigo === 'MSG-115' ? actualizar.error : null);
  const gastos = lista.data ?? [];

  const columnas: Columna<Gasto>[] = [
    { id: 'concepto', header: 'Concepto', accessorFn: (g) => g.concepto, meta: { clase: 'whitespace-normal' } },
    { id: 'monto', header: 'Monto', accessorFn: (g) => g.monto, cell: ({ row }) => soles(row.original.monto), meta: { numerica: true } },
    { id: 'fecha', header: 'Fecha', accessorFn: (g) => g.fecha, cell: ({ row }) => dia(row.original.fecha) },
    { id: 'categoria', header: 'Categoría', accessorFn: (g) => g.categoria },
    {
      id: 'acciones',
      header: 'Acciones',
      enableSorting: false,
      cell: ({ row: { original: g } }) => (
        <div className="flex justify-end gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={abrir(() => abrirEdicion.mutate(g.id))}>
            Editar
          </Button>
          <Button type="button" variant="ghost" size="sm" className="text-destructive-strong" onClick={abrir(() => setAEliminar(g))}>
            Eliminar
          </Button>
        </div>
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-section">
      <PageHeader
        titulo="Gastos operativos"
        acciones={
          !registro && (
            <Button type="button" onClick={abrir(() => setRegistro(VACIO))}>
              Nuevo Gasto
            </Button>
          )
        }
      />

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {errorPagina && <Mensaje tono="error">{leerErrorApi(errorPagina).mensaje}</Mensaje>}

      {registro && (
        <form
          className={SUPERFICIE}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setExito(null);
            registrar.mutate(registro);
          }}
        >
          <TituloSeccion>Registrar gasto</TituloSeccion>
          <CamposGasto
            form={registro}
            categorias={categorias.data ?? []}
            areas={areas.data ?? []}
            error={errorRegistro}
            cambiar={(campo, valor) => setRegistro({ ...registro, [campo]: valor })}
          />
          {errorRegistro && <Mensaje tono="error">{errorRegistro.mensaje}</Mensaje>}
          <Acciones>
            <Button type="button" variant="outline" disabled={registrar.isPending} onClick={abrir(() => setRegistro(null))}>
              Cancelar
            </Button>
            <Button type="submit" disabled={registrar.isPending}>
              {registrar.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </Acciones>
        </form>
      )}

      <section className="flex flex-col gap-3">
        <TituloSeccion>Historial de gastos</TituloSeccion>
        <form className="flex flex-wrap items-end gap-3" onSubmit={buscar} noValidate>
          <Campo etiqueta="Filtro por categoría" className="w-full sm:w-56">
            <NativeSelect value={criterios.categoriaId} onChange={(e) => setCriterios({ ...criterios, categoriaId: e.target.value })}>
              <option value="">Todas las categorías</option>
              {(categorias.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </NativeSelect>
          </Campo>
          <Campo etiqueta="Fecha inicial" className="w-full sm:w-44">
            <Input type="date" value={criterios.desde} onChange={(e) => setCriterios({ ...criterios, desde: e.target.value })} />
          </Campo>
          <Campo etiqueta="Fecha final" className="w-full sm:w-44">
            <Input type="date" value={criterios.hasta} onChange={(e) => setCriterios({ ...criterios, hasta: e.target.value })} />
          </Campo>
          <Button type="submit" variant="outline">Buscar</Button>
          <Button
            type="button"
            variant="ghost"
            onClick={abrir(() => {
              setCriterios(SIN_FILTRO);
              setFiltro(SIN_FILTRO);
            })}
          >
            Limpiar filtros
          </Button>
        </form>
        <DataTable
          columnas={columnas}
          datos={gastos}
          idDeFila={(g) => String(g.id)}
          cargando={lista.isPending}
          vacio={lista.isError ? 'No se pudo cargar el listado.' : 'No se encontraron gastos registrados para los criterios seleccionados.'}
        />
      </section>

      <UtilidadPeriodo />

      {edicion && (
        <Modal titulo="Editar gasto" alCerrar={abrir(() => setEdicion(null))} ocupado={actualizar.isPending} amplio>
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              actualizar.mutate(edicion);
            }}
          >
            <CamposGasto
              form={edicion.form}
              categorias={categorias.data ?? []}
              areas={areas.data ?? []}
              error={errorEdicion}
              cambiar={(campo, valor) => setEdicion({ ...edicion, form: { ...edicion.form, [campo]: valor } })}
            />
            {errorEdicion && <Mensaje tono="error">{errorEdicion.mensaje}</Mensaje>}
            <Acciones>
              <Button type="button" variant="outline" disabled={actualizar.isPending} onClick={abrir(() => setEdicion(null))}>
                Cancelar
              </Button>
              <Button type="submit" disabled={actualizar.isPending}>
                {actualizar.isPending ? 'Guardando…' : 'Guardar'}
              </Button>
            </Acciones>
          </form>
        </Modal>
      )}

      <ConfirmDialog
        abierto={aEliminar !== null}
        titulo="Eliminar gasto"
        descripcion={
          aEliminar && (
            <>
              <span className="block">
                {aEliminar.concepto} — {soles(aEliminar.monto)} ({dia(aEliminar.fecha)})
              </span>
              <span className="block">¿Está seguro de eliminar este gasto operativo? Esta acción no se puede deshacer.</span>
            </>
          )
        }
        textoConfirmar="Confirmar Eliminación"
        textoOcupado="Eliminando…"
        ocupado={eliminar.isPending}
        destructivo
        alConfirmar={() => aEliminar && eliminar.mutate(aEliminar.id)}
        alCancelar={abrir(() => setAEliminar(null))}
      />
    </section>
  );
}
