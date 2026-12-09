import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { CamposTipoTransaccion, type FormularioTipo } from '../componentes/CamposTipoTransaccion';
import { DetalleTipo, EliminarTipo, nombreEstado } from '../componentes/ModalesTipoTransaccion';
import { EyeIcon, PencilIcon, SearchIcon, TagsIcon, Trash2Icon } from 'lucide-react';
import { toast } from 'sonner';
import { Alerta } from '@/componentes/Alerta';
import { BotonNuevo } from '@/componentes/BotonNuevo';
import { DialogoFormulario } from '@/componentes/DialogoFormulario';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { EtiquetaEstado } from '@/componentes/EtiquetaEstado';
import { MenuAcciones } from '@/componentes/MenuAcciones';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { TableCell, TableRow } from '@/componentes/ui/table';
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
  const [formulario, setFormulario] = useState<Formulario | null>(null);
  const [detalle, setDetalle] = useState<TipoTransaccionNegocio | null>(null);
  const [aEliminar, setAEliminar] = useState<TipoTransaccionNegocio | null>(null);

  const lista = useQuery({
    queryKey: ['tipos-transaccion', filtro],
    queryFn: async () => (await api.get<TipoTransaccionNegocio[]>(RUTA, { params: filtro })).data,
  });
  const refrescar = () => consultas.invalidateQueries({ queryKey: ['tipos-transaccion'] });
  const terminar = (mensaje: string) => {
    toast.success(mensaje);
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

  const errorLectura = lista.error ?? verDetalle.error ?? abrirEdicion.error ?? verificar.error;
  const errorGuardado = guardar.error ? leerErrorApi(guardar.error) : null;
  const tipos = lista.data ?? [];
  const filtrado = Boolean(filtro.nombre || filtro.estado);

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={TagsIcon}
        titulo="Tipos de transacción"
        acciones={<BotonNuevo entidad="tipo de transacción" onClick={abrir(() => setFormulario({ form: VACIO }))} />}
      />

      {errorLectura && <Alerta tono="error">{leerErrorApi(errorLectura).mensaje}</Alerta>}

      <div className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Listado de tipos</h2>
        <form className="flex flex-wrap items-center gap-2" onSubmit={buscar}>
          <Input
            type="search"
            className="w-full sm:max-w-64"
            aria-label="Búsqueda por nombre"
            placeholder="Nombre"
            value={busqueda.nombre}
            onChange={(e) => setBusqueda({ ...busqueda, nombre: e.target.value })}
          />
          <NativeSelect
            className="w-full sm:w-48"
            aria-label="Filtro por estado"
            value={busqueda.estado}
            onChange={(e) => setBusqueda({ ...busqueda, estado: e.target.value })}
          >
            <option value="">Todos los estados</option>
            <option value="ACTIVO">Activo</option>
            <option value="INACTIVO">Inactivo</option>
          </NativeSelect>
          <Button type="submit">
            <SearchIcon data-icon="inline-start" />
            Buscar
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={abrir(() => {
              setBusqueda(SIN_FILTRO);
              setFiltro(SIN_FILTRO);
            })}
          >
            Limpiar Filtro
          </Button>
        </form>
        <p className="text-sm text-muted-foreground">Total de registros: {tipos.length}</p>
        <TablaDatos
          columnas={['Código', 'Nombre', 'Descripción', 'Estado', { contenido: <span className="sr-only">Acciones</span>, className: 'w-12' }]}
          filas={tipos.length}
          cargando={lista.isPending}
          vacio={{
            titulo: lista.isError
              ? 'No se pudo cargar el listado.'
              : filtrado
                ? 'No se encontraron tipos de transacción que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.'
                : 'No se encontraron tipos de transacción registrados en el sistema. Puede iniciar el registro de un nuevo tipo desde el módulo correspondiente.',
            icono: TagsIcon,
          }}
        >
          {tipos.map((t) => (
            <TableRow key={t.id}>
              <TableCell>{t.codigo}</TableCell>
              <TableCell className="font-medium">{t.nombre}</TableCell>
              <TableCell>{resumida(t.descripcion)}</TableCell>
              <TableCell>
                <EtiquetaEstado tono={t.estado === 'ACTIVO' ? 'verde' : 'gris'} punto>
                  {nombreEstado(t.estado)}
                </EtiquetaEstado>
              </TableCell>
              <TableCell>
                <div className="flex justify-end">
                  <MenuAcciones
                    etiqueta={`Acciones de ${t.nombre}`}
                    acciones={[
                      { etiqueta: 'Ver detalle', icono: EyeIcon, alSeleccionar: abrir(() => verDetalle.mutate(t.id)) },
                      { etiqueta: 'Editar', icono: PencilIcon, alSeleccionar: abrir(() => abrirEdicion.mutate(t.id)) },
                      { etiqueta: 'Eliminar', icono: Trash2Icon, destructiva: true, alSeleccionar: abrir(() => verificar.mutate(t.id)) },
                    ]}
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>

      {detalle && <DetalleTipo tipo={detalle} cerrar={() => setDetalle(null)} />}

      {formulario && (
        <DialogoFormulario
          titulo={formulario.id ? 'Editar tipo de transacción' : 'Registrar tipo de transacción'}
          icono={formulario.id ? PencilIcon : TagsIcon}
          enviando={guardar.isPending}
          error={errorGuardado && !['nombre', 'estado', 'descripcion'].includes(errorGuardado.campo ?? '') ? errorGuardado.mensaje : null}
          alEnviar={() => guardar.mutate(formulario)}
          alCerrar={abrir(() => setFormulario(null))}
        >
          <CamposTipoTransaccion
            form={formulario.form}
            error={errorGuardado}
            cambiar={(campo, valor) => setFormulario({ ...formulario, form: { ...formulario.form, [campo]: valor } })}
          />
        </DialogoFormulario>
      )}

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
