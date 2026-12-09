import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { DesgloseMecanicos } from '../componentes/DesgloseMecanicos';
import { TotalesIngresos } from '../componentes/TotalesIngresos';
import { SearchIcon, Trash2Icon, TrendingUpIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Alerta } from '@/componentes/Alerta';
import { BotonNuevo } from '@/componentes/BotonNuevo';
import { Campo } from '@/componentes/Campo';
import { DialogoConfirmacion } from '@/componentes/DialogoConfirmacion';
import { DialogoFormulario } from '@/componentes/DialogoFormulario';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { MenuAcciones } from '@/componentes/MenuAcciones';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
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
  const [abierto, setAbierto] = useState(false);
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
      toast.success(r.mensaje);
      setAbierto(false);
      setForm(vacio());
      return refrescar();
    },
  });
  const eliminar = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ mensaje: string }>(`/ingresos/${id}`, { data: { motivo } })).data,
    onSuccess: (r) => {
      toast.success(r.mensaje);
      setAEliminar(null);
      return refrescar();
    },
  });

  const limpiarAvisos = () => {
    registrar.reset();
    eliminar.reset();
  };

  const errorRegistro = registrar.error ? leerErrorApi(registrar.error) : null;
  const errorEliminar = eliminar.error ? leerErrorApi(eliminar.error) : null;
  const errorLectura = lista.error ?? areas.error ?? mecanicos.error;
  const ingresos = lista.data ?? [];
  const control = (campo: keyof typeof form) => ({
    value: form[campo],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [campo]: e.target.value }),
  });
  const msg = (campo: keyof typeof form) => (errorRegistro?.campo === campo ? errorRegistro.mensaje : undefined);

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={TrendingUpIcon}
        titulo="Ingresos"
        acciones={
          <BotonNuevo
            entidad="ingreso"
            onClick={() => {
              limpiarAvisos();
              setAbierto(true);
            }}
          />
        }
      />

      {errorLectura && <Alerta tono="error">{leerErrorApi(errorLectura).mensaje}</Alerta>}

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
          columnas={['Código', 'Fecha', 'Área', { contenido: 'Monto', className: 'text-right' }, 'Concepto', { contenido: <span className="sr-only">Acciones</span>, className: 'w-12' }]}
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
                  <MenuAcciones
                    etiqueta={`Acciones de ${i.codigo}`}
                    acciones={[
                      {
                        etiqueta: 'Eliminar ingreso',
                        icono: Trash2Icon,
                        destructiva: true,
                        alSeleccionar: () => {
                          limpiarAvisos();
                          setMotivo('');
                          setAEliminar(i);
                        },
                      },
                    ]}
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>

      <TotalesIngresos areas={areas.data ?? []} />

      <DesgloseMecanicos />

      {abierto && (
        <DialogoFormulario
          titulo="Registrar ingreso"
          icono={TrendingUpIcon}
          ancho="amplio"
          etiquetaEnviar="Registrar Ingreso"
          enviando={registrar.isPending}
          error={errorRegistro && !['areaId', 'empleadoId', 'monto', 'concepto', 'fecha'].includes(errorRegistro.campo ?? '') ? errorRegistro.mensaje : null}
          alEnviar={() => registrar.mutate(form)}
          alCerrar={() => {
            limpiarAvisos();
            setAbierto(false);
            setForm(vacio());
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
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
            <Campo id="ingreso-fecha" etiqueta="Fecha de Registro" error={msg('fecha')}>
              <Input type="date" max={hoy()} {...control('fecha')} />
            </Campo>
            <Campo id="ingreso-concepto" etiqueta="Concepto" error={msg('concepto')} className="sm:col-span-2">
              <Input maxLength={200} {...control('concepto')} />
            </Campo>
          </div>
          {esTaller && mecanicos.data?.length === 0 && (
            <Alerta tono="error">No existen mecánicos activos disponibles para asociar al ingreso.</Alerta>
          )}
        </DialogoFormulario>
      )}

      {aEliminar && (
        <DialogoConfirmacion
          titulo="Eliminar ingreso"
          descripcion="¿Está seguro de que desea eliminar el ingreso seleccionado? Esta acción es permanente e irreversible."
          etiquetaConfirmar="Confirmar Eliminación"
          procesando={eliminar.isPending}
          error={eliminar.error && errorEliminar?.campo !== 'motivo' ? errorEliminar?.mensaje : null}
          alConfirmar={() => eliminar.mutate(aEliminar.id)}
          alCerrar={() => {
            limpiarAvisos();
            setAEliminar(null);
            void refrescar();
          }}
        >
          <p className="text-sm">
            {aEliminar.codigo} — {aEliminar.concepto} (S/ {aEliminar.monto.toFixed(2)})
          </p>
          <Campo id="ingreso-motivo" etiqueta="Motivo de Eliminación" error={errorEliminar?.campo === 'motivo' ? errorEliminar.mensaje : undefined}>
            <Input maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          </Campo>
        </DialogoConfirmacion>
      )}
    </section>
  );
}
