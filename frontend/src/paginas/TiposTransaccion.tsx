import { Campo } from '@/componentes/Campo';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Acciones, SUPERFICIE, TituloSeccion } from '@/componentes/Panel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { CamposTipoTransaccion, type FormularioTipo } from '../componentes/CamposTipoTransaccion';
import { DetalleTipo, EliminarTipo, nombreEstado } from '../componentes/ModalesTipoTransaccion';
import type { TipoTransaccionNegocio } from '../tipos';

// MOD-09 Tipos de transacción (ILA-0008 a ILA-0011): INT-008 a INT-011 en una pantalla.

const VACIO: FormularioTipo = { nombre: '', descripcion: '', estado: '' };
const SIN_FILTRO = { nombre: '', estado: '' };
const RUTA = '/tipos-transaccion';

const obtener = async (id: number) => (await api.get<TipoTransaccionNegocio>(`${RUTA}/${id}`)).data;
const resumida = (texto: string | null) => (!texto ? '—' : texto.length > 60 ? `${texto.slice(0, 60)}…` : texto);

// Sin id es un alta; con id, una edición con la versión leída.
interface Formulario {
  id?: number;
  version?: number;
  form: FormularioTipo;
}

export default function TiposTransaccion() {
  const consultas = useQueryClient();
  const [busqueda, setBusqueda] = useState(SIN_FILTRO);
  const [filtro, setFiltro] = useState(SIN_FILTRO);
  const [exito, setExito] = useState<string | null>(null);
  const [formulario, setFormulario] = useState<Formulario | null>(null);
  const [detalle, setDetalle] = useState<TipoTransaccionNegocio | null>(null);
  const [aEliminar, setAEliminar] = useState<TipoTransaccionNegocio | null>(null);

  const lista = useQuery({
    queryKey: ['tipos-transaccion', filtro],
    queryFn: async () => (await api.get<TipoTransaccionNegocio[]>(RUTA, { params: filtro })).data,
  });
  const refrescar = () => consultas.invalidateQueries({ queryKey: ['tipos-transaccion'] });
  const terminar = (mensaje: string) => {
    setExito(mensaje);
    setFormulario(null);
    setAEliminar(null);
    return refrescar();
  };

  const guardar = useMutation({
    mutationFn: async ({ id, version, form }: Formulario) =>
      id
        ? (await api.put<{ mensaje: string }>(`${RUTA}/${id}`, { ...form, version })).data
        : (await api.post<{ mensaje: string }>(RUTA, form)).data,
    onSuccess: (r) => terminar(r.mensaje), // MSG-20 o MSG-40
  });
  const verDetalle = useMutation({ mutationFn: obtener, onSuccess: setDetalle });
  const abrirEdicion = useMutation({
    mutationFn: obtener,
    onSuccess: (t) =>
      setFormulario({
        id: t.id,
        version: t.version,
        form: { nombre: t.nombre, descripcion: t.descripcion ?? '', estado: t.estado },
      }),
  });
  // BTN-17: con dependencias responde MSG-44 y no abre el modal.
  const verificar = useMutation({
    mutationFn: async (id: number) => (await api.get<TipoTransaccionNegocio>(`${RUTA}/${id}/eliminacion`)).data,
    onSuccess: setAEliminar,
  });
  const eliminar = useMutation({
    mutationFn: async ({ id, ...datos }: { id: number; motivo: string; observaciones: string }) =>
      (await api.delete<{ mensaje: string }>(`${RUTA}/${id}`, { data: datos })).data,
    onSuccess: (r) => terminar(r.mensaje), // MSG-43
  });

  const limpiarAvisos = () => {
    setExito(null);
    guardar.reset();
    verDetalle.reset();
    abrirEdicion.reset();
    verificar.reset();
    eliminar.reset();
  };

  const abrir = (accion: () => void) => () => {
    limpiarAvisos();
    accion();
  };

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    limpiarAvisos();
    setFiltro({ ...busqueda, nombre: busqueda.nombre.trim() });
    void refrescar();
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    setExito(null);
    if (formulario) guardar.mutate(formulario);
  };

  const errorLectura = lista.error ?? verDetalle.error ?? abrirEdicion.error ?? verificar.error;
  const errorGuardado = guardar.error ? leerErrorApi(guardar.error) : null;
  const tipos = lista.data ?? [];
  const filtrado = Boolean(filtro.nombre || filtro.estado);

  const columnas: Columna<TipoTransaccionNegocio>[] = [
    { id: 'codigo', header: 'Código', accessorFn: (t) => t.codigo },
    { id: 'nombre', header: 'Nombre', accessorFn: (t) => t.nombre },
    {
      id: 'descripcion',
      header: 'Descripción',
      accessorFn: (t) => resumida(t.descripcion),
      meta: { clase: 'whitespace-normal' },
    },
    {
      id: 'estado',
      header: 'Estado',
      accessorFn: (t) => nombreEstado(t.estado),
      cell: ({ row: { original: t } }) => <StatusBadge estado={t.estado}>{nombreEstado(t.estado)}</StatusBadge>,
    },
    {
      id: 'acciones',
      header: 'Acciones',
      enableSorting: false,
      cell: ({ row: { original: t } }) => (
        <div className="flex justify-end gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={abrir(() => verDetalle.mutate(t.id))}>
            Ver Detalle
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={abrir(() => abrirEdicion.mutate(t.id))}>
            Editar
          </Button>
          <Button type="button" variant="ghost" size="sm" className="text-destructive-strong" onClick={abrir(() => verificar.mutate(t.id))}>
            Eliminar
          </Button>
        </div>
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-section">
      <PageHeader
        titulo="Tipos de transacción"
        acciones={
          !formulario && (
            <Button type="button" onClick={abrir(() => setFormulario({ form: VACIO }))}>
              Nuevo Tipo de Transacción
            </Button>
          )
        }
      />

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {errorLectura && <Mensaje tono="error">{leerErrorApi(errorLectura).mensaje}</Mensaje>}

      {formulario && (
        <form className={SUPERFICIE} onSubmit={enviar} noValidate>
          <TituloSeccion>{formulario.id ? 'Editar tipo de transacción' : 'Registrar tipo de transacción'}</TituloSeccion>
          <CamposTipoTransaccion
            form={formulario.form}
            error={errorGuardado}
            cambiar={(campo, valor) => setFormulario({ ...formulario, form: { ...formulario.form, [campo]: valor } })}
          />
          {errorGuardado && <Mensaje tono="error">{errorGuardado.mensaje}</Mensaje>}
          <Acciones>
            <Button type="button" variant="outline" disabled={guardar.isPending} onClick={abrir(() => setFormulario(null))}>
              Cancelar
            </Button>
            <Button type="submit" disabled={guardar.isPending}>
              {guardar.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </Acciones>
        </form>
      )}

      <section className="flex flex-col gap-3">
        <TituloSeccion>Listado de tipos</TituloSeccion>
        <form className="flex flex-wrap items-end gap-3" onSubmit={buscar}>
          <Campo etiqueta="Búsqueda por nombre" className="w-full sm:w-72">
            <Input placeholder="Nombre" value={busqueda.nombre} onChange={(e) => setBusqueda({ ...busqueda, nombre: e.target.value })} />
          </Campo>
          <Campo
            etiqueta="Filtro por estado"
            className="w-full sm:w-48"
          >
            <NativeSelect value={busqueda.estado} onChange={(e) => setBusqueda({ ...busqueda, estado: e.target.value })}>
              <option value="">Todos los estados</option>
              <option value="ACTIVO">Activo</option>
              <option value="INACTIVO">Inactivo</option>
            </NativeSelect>
          </Campo>
          <Button type="submit" variant="outline">Buscar</Button>
          <Button
            type="button"
            variant="ghost"
            onClick={abrir(() => {
              setBusqueda(SIN_FILTRO);
              setFiltro(SIN_FILTRO);
            })}
          >
            Limpiar Filtro
          </Button>
        </form>
        <p data-slot="texto" className="text-aux text-muted-foreground">Total de registros: {tipos.length}</p>
        <DataTable
          columnas={columnas}
          datos={tipos}
          idDeFila={(t) => String(t.id)}
          cargando={lista.isPending}
          vacio={
            lista.isError
              ? 'No se pudo cargar el listado.'
              : filtrado
                ? 'No se encontraron tipos de transacción que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.'
                : 'No se encontraron tipos de transacción registrados en el sistema. Puede iniciar el registro de un nuevo tipo desde el módulo correspondiente.'
          }
        />
      </section>

      {detalle && <DetalleTipo tipo={detalle} cerrar={() => setDetalle(null)} />}

      {aEliminar && (
        <EliminarTipo
          tipo={aEliminar}
          error={eliminar.error ? leerErrorApi(eliminar.error) : null}
          eliminando={eliminar.isPending}
          cancelar={abrir(() => setAEliminar(null))}
          confirmar={(datos) => eliminar.mutate({ id: aEliminar.id, ...datos })}
        />
      )}
    </section>
  );
}
