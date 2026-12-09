import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PlusIcon, ReceiptTextIcon, TrendingDownIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { CamposGasto, errorEnCampo, type FormularioGasto } from '../componentes/CamposGasto';
import { UtilidadPeriodo } from '../componentes/UtilidadPeriodo';
import { Alerta } from '@/componentes/Alerta';
import { Dialogo } from '@/componentes/Dialogo';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Spinner } from '@/componentes/ui/spinner';
import { TableCell, TableRow } from '@/componentes/ui/table';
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

  const girando = <Spinner aria-hidden="true" role="presentation" />;

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={TrendingDownIcon}
        titulo="Gastos operativos"
        descripcion="Registre, consulte y corrija los gastos del negocio, y calcule la utilidad del período."
        acciones={
          !registro && (
            <Button onClick={abrir(() => setRegistro(VACIO))}>
              <PlusIcon data-icon="inline-start" />
              Nuevo Gasto
            </Button>
          )
        }
      />

      {exito && <Alerta tono="exito">{exito}</Alerta>}
      {errorPagina && <Alerta tono="error">{leerErrorApi(errorPagina).mensaje}</Alerta>}

      {registro && (
        <Card>
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              setExito(null);
              registrar.mutate(registro);
            }}
          >
            <CardHeader>
              <CardTitle>Registrar gasto</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <CamposGasto
                form={registro}
                categorias={categorias.data ?? []}
                areas={areas.data ?? []}
                error={errorRegistro}
                cambiar={(campo, valor) => setRegistro({ ...registro, [campo]: valor })}
              />
              {errorRegistro && !errorEnCampo(errorRegistro) && <Alerta tono="error">{errorRegistro.mensaje}</Alerta>}
            </CardContent>
            <CardFooter>
              <Button variant="secondary" disabled={registrar.isPending} onClick={abrir(() => setRegistro(null))}>
                Cancelar
              </Button>
              <Button type="submit" disabled={registrar.isPending}>
                {registrar.isPending && girando}
                {registrar.isPending ? 'Guardando…' : 'Guardar'}
              </Button>
            </CardFooter>
          </form>
        </Card>
      )}

      <section className="flex flex-col gap-3" aria-label="Historial de gastos">
        <h2 className="text-lg font-semibold">Historial de gastos</h2>
        <form className="flex flex-wrap items-end gap-3" onSubmit={buscar} noValidate>
          <NativeSelect
            aria-label="Filtro por categoría"
            className="w-full sm:w-56"
            value={criterios.categoriaId}
            onChange={(e) => setCriterios({ ...criterios, categoriaId: e.target.value })}
          >
            <option value="">Todas las categorías</option>
            {(categorias.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </NativeSelect>
          <Input
            type="date"
            aria-label="Fecha inicial"
            className="w-auto"
            value={criterios.desde}
            onChange={(e) => setCriterios({ ...criterios, desde: e.target.value })}
          />
          <Input
            type="date"
            aria-label="Fecha final"
            className="w-auto"
            value={criterios.hasta}
            onChange={(e) => setCriterios({ ...criterios, hasta: e.target.value })}
          />
          <Button type="submit">Buscar</Button>
          <Button
            variant="secondary"
            onClick={abrir(() => {
              setCriterios(SIN_FILTRO);
              setFiltro(SIN_FILTRO);
            })}
          >
            Limpiar filtros
          </Button>
        </form>
        <TablaDatos
          columnas={[
            'Concepto',
            { contenido: 'Monto', className: 'text-right' },
            'Fecha',
            'Categoría',
            { contenido: 'Acciones', className: 'text-right' },
          ]}
          filas={gastos.length}
          cargando={lista.isPending}
          vacio={{
            titulo: lista.isError
              ? 'No se pudo cargar el listado.'
              : 'No se encontraron gastos registrados para los criterios seleccionados.',
            icono: ReceiptTextIcon,
          }}
        >
          {gastos.map((g) => (
            <TableRow key={g.id}>
              <TableCell>{g.concepto}</TableCell>
              <TableCell className="text-right tabular-nums">{soles(g.monto)}</TableCell>
              <TableCell className="tabular-nums">{dia(g.fecha)}</TableCell>
              <TableCell>{g.categoria}</TableCell>
              <TableCell>
                <div className="flex justify-end gap-2">
                  <Button variant="secondary" size="sm" onClick={abrir(() => abrirEdicion.mutate(g.id))}>
                    Editar
                  </Button>
                  <Button variant="secondary" size="sm" onClick={abrir(() => setAEliminar(g))}>
                    Eliminar
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </section>

      <UtilidadPeriodo />

      {edicion && (
        <Dialogo
          titulo="Editar gasto"
          ancho="amplio"
          alCerrar={abrir(() => setEdicion(null))}
          pie={
            <>
              <Button variant="secondary" disabled={actualizar.isPending} onClick={abrir(() => setEdicion(null))}>
                Cancelar
              </Button>
              <Button type="submit" form="form-editar-gasto" disabled={actualizar.isPending}>
                {actualizar.isPending && girando}
                {actualizar.isPending ? 'Guardando…' : 'Guardar'}
              </Button>
            </>
          }
        >
          <form
            id="form-editar-gasto"
            className="flex flex-col gap-4"
            aria-label="Edición del gasto"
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
            {errorEdicion && !errorEnCampo(errorEdicion) && <Alerta tono="error">{errorEdicion.mensaje}</Alerta>}
          </form>
        </Dialogo>
      )}

      {aEliminar && (
        <Dialogo
          titulo="Eliminar gasto"
          alCerrar={abrir(() => setAEliminar(null))}
          pie={
            <>
              <Button variant="secondary" disabled={eliminar.isPending} onClick={abrir(() => setAEliminar(null))}>
                Cancelar
              </Button>
              <Button variant="destructive" disabled={eliminar.isPending} onClick={() => eliminar.mutate(aEliminar.id)}>
                {eliminar.isPending && girando}
                {eliminar.isPending ? 'Eliminando…' : 'Confirmar Eliminación'}
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-2 text-sm">
            <p className="font-medium tabular-nums">
              {aEliminar.concepto} — {soles(aEliminar.monto)} ({dia(aEliminar.fecha)})
            </p>
            <p>¿Está seguro de eliminar este gasto operativo? Esta acción no se puede deshacer.</p>
          </div>
        </Dialogo>
      )}
    </section>
  );
}
