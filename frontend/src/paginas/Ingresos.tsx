import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { DesgloseMecanicos } from '../componentes/DesgloseMecanicos';
import { TotalesIngresos } from '../componentes/TotalesIngresos';
import { SearchIcon, TrendingUpIcon } from 'lucide-react';
import { Alerta } from '@/componentes/Alerta';
import { Campo } from '@/componentes/Campo';
import { Dialogo } from '@/componentes/Dialogo';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { TableCell, TableRow } from '@/componentes/ui/table';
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
  });
  const msg = (campo: keyof typeof form) => (errorRegistro?.campo === campo ? errorRegistro.mensaje : undefined);

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina icono={TrendingUpIcon} titulo="Ingresos" />

      {exito && <Alerta tono="exito">{exito}</Alerta>}
      {errorLectura && <Alerta tono="error">{leerErrorApi(errorLectura).mensaje}</Alerta>}

      <Card>
        <CardHeader>
          <CardTitle>Registrar ingreso</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              setExito(null);
              registrar.mutate(form);
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Campo id="ingreso-area" etiqueta="Área de Negocio" error={msg('areaId')}>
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
              <Campo id="ingreso-mecanico" etiqueta="Mecánico responsable" error={msg('empleadoId')}>
                <NativeSelect {...control('empleadoId')} disabled={!esTaller}>
                  <option value="">{esTaller ? 'Seleccione un mecánico…' : 'Solo para Servicio de Taller'}</option>
                  {(mecanicos.data ?? []).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre}
                    </option>
                  ))}
                </NativeSelect>
              </Campo>
              <Campo id="ingreso-monto" etiqueta="Monto (S/)" error={msg('monto')}>
                <Input inputMode="decimal" {...control('monto')} />
              </Campo>
              <Campo id="ingreso-concepto" etiqueta="Concepto" error={msg('concepto')}>
                <Input maxLength={200} {...control('concepto')} />
              </Campo>
              <Campo id="ingreso-fecha" etiqueta="Fecha de Registro" error={msg('fecha')}>
                <Input type="date" max={hoy()} {...control('fecha')} />
              </Campo>
            </div>
            {esTaller && mecanicos.data?.length === 0 && (
              <Alerta tono="error">No existen mecánicos activos disponibles para asociar al ingreso.</Alerta>
            )}
            {errorRegistro && !['areaId', 'empleadoId', 'monto', 'concepto', 'fecha'].includes(errorRegistro.campo ?? '') && <Alerta tono="error">{errorRegistro.mensaje}</Alerta>}
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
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
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Ingresos registrados</h2>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            limpiarAvisos();
            setFiltro(busqueda.trim());
            void refrescar();
          }}
        >
          <Input
            type="search"
            className="w-full sm:max-w-72"
            aria-label="Buscar ingreso por código, fecha o área"
            placeholder="Código, fecha o área"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          <Button type="submit">
            <SearchIcon data-icon="inline-start" />
            Buscar
          </Button>
        </form>
        <TablaDatos
          columnas={['Código', 'Fecha', 'Área', { contenido: 'Monto', className: 'text-right' }, 'Concepto', { contenido: 'Acciones', className: 'text-right' }]}
          filas={ingresos.length}
          cargando={lista.isPending}
          vacio={{
            titulo: lista.isError ? 'No se pudo cargar el listado.' : 'No hay ingresos para mostrar.',
            icono: TrendingUpIcon,
          }}
        >
          {ingresos.map((i) => (
            <TableRow key={i.id}>
              <TableCell>{i.codigo}</TableCell>
              <TableCell className="tabular-nums">{dia(i.fecha)}</TableCell>
              <TableCell>{i.area}</TableCell>
              <TableCell className="text-right tabular-nums">S/ {i.monto.toFixed(2)}</TableCell>
              <TableCell>{i.concepto}</TableCell>
              <TableCell>
                <div className="flex justify-end">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      limpiarAvisos();
                      setMotivo('');
                      setAEliminar(i);
                    }}
                  >
                    Eliminar Ingreso
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>

      <TotalesIngresos areas={areas.data ?? []} />

      <DesgloseMecanicos />

      {aEliminar && (
        <Dialogo
          titulo="Eliminar ingreso"
          alCerrar={() => {
            limpiarAvisos();
            setAEliminar(null);
            void refrescar();
          }}
        >
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              eliminar.mutate(aEliminar.id);
            }}
          >
            <p className="text-sm">
              {aEliminar.codigo} — {aEliminar.concepto} (S/ {aEliminar.monto.toFixed(2)})
            </p>
            <p className="text-sm">¿Está seguro de que desea eliminar el ingreso seleccionado? Esta acción es permanente e irreversible.</p>
            <Campo id="ingreso-motivo" etiqueta="Motivo de Eliminación" error={eliminar.error && leerErrorApi(eliminar.error).campo === 'motivo' ? leerErrorApi(eliminar.error).mensaje : undefined}>
              <Input
                maxLength={300}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
              />
            </Campo>
            {eliminar.error && leerErrorApi(eliminar.error).campo !== 'motivo' && <Alerta tono="error">{leerErrorApi(eliminar.error).mensaje}</Alerta>}
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={eliminar.isPending}
                onClick={() => {
                  limpiarAvisos();
                  setAEliminar(null);
                  void refrescar();
                }}
              >
                Cancelar
              </Button>
              <Button type="submit" variant="destructive" disabled={eliminar.isPending}>
                {eliminar.isPending ? 'Eliminando…' : 'Confirmar Eliminación'}
              </Button>
            </div>
          </form>
        </Dialogo>
      )}
    </section>
  );
}
