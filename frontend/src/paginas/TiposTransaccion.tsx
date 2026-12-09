import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { CamposTipoTransaccion, type FormularioTipo } from '../componentes/CamposTipoTransaccion';
import { DetalleTipo, EliminarTipo, nombreEstado } from '../componentes/ModalesTipoTransaccion';
import { SearchIcon, TagsIcon, PlusIcon } from 'lucide-react';
import { Alerta } from '@/componentes/Alerta';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { EtiquetaEstado } from '@/componentes/EtiquetaEstado';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/componentes/ui/card';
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

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={TagsIcon}
        titulo="Tipos de transacción"
        acciones={
          !formulario && (
            <Button onClick={abrir(() => setFormulario({ form: VACIO }))}>
              <PlusIcon data-icon="inline-start" />
              Nuevo Tipo de Transacción
            </Button>
          )
        }
      />

      {exito && <Alerta tono="exito">{exito}</Alerta>}
      {errorLectura && <Alerta tono="error">{leerErrorApi(errorLectura).mensaje}</Alerta>}

      {formulario && (
        <Card>
          <CardHeader>
            <CardTitle>{formulario.id ? 'Editar tipo de transacción' : 'Registrar tipo de transacción'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="flex flex-col gap-4" onSubmit={enviar} noValidate>
              <CamposTipoTransaccion
                form={formulario.form}
                error={errorGuardado}
                cambiar={(campo, valor) => setFormulario({ ...formulario, form: { ...formulario.form, [campo]: valor } })}
              />
              {errorGuardado && !['nombre', 'estado', 'descripcion'].includes(errorGuardado.campo ?? '') && <Alerta tono="error">{errorGuardado.mensaje}</Alerta>}
              <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" variant="secondary" disabled={guardar.isPending} onClick={abrir(() => setFormulario(null))}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={guardar.isPending}>
                  {guardar.isPending ? 'Guardando…' : 'Guardar'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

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
          columnas={['Código', 'Nombre', 'Descripción', 'Estado', { contenido: 'Acciones', className: 'text-right' }]}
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
                <div className="flex flex-wrap justify-end gap-1">
                  <Button variant="secondary" size="sm" onClick={abrir(() => verDetalle.mutate(t.id))}>
                    Ver Detalle
                  </Button>
                  <Button variant="secondary" size="sm" onClick={abrir(() => abrirEdicion.mutate(t.id))}>
                    Editar
                  </Button>
                  <Button variant="secondary" size="sm" onClick={abrir(() => verificar.mutate(t.id))}>
                    Eliminar
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>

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
