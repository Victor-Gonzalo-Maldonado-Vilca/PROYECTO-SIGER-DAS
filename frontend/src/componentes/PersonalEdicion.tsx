import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Campo } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { Modal } from '@/componentes/Modal';
import { Acciones } from '@/componentes/Panel';
import { Cargando, Sutil } from '@/componentes/PersonalSutil';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { api, leerErrorApi } from '../api/cliente';

export interface FilaEmpleado {
  id: number;
  codigo: string;
  nombreCompleto: string;
  dni: string;
  cargo: string;
  rol: string;
}

export interface DetalleEmpleado extends FilaEmpleado {
  direccion: string;
  telefono: string;
  sueldo: number | null;
  version: number;
}

export const soles = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const ROLES: Record<string, string> = { GERENTE: 'Gerente', VENDEDOR: 'Vendedor', MECANICO: 'Mecánico' };

// Permite al modal saber que se está guardando y no cerrarse.
const CLAVE_EDICION = ['empleados', 'editar'];

// MOD-09 (ILA-0029): carga el empleado y muestra el formulario solo cuando hay datos.
export function ModalEdicion(props: { empleadoId: number; alCerrar: () => void; alGuardar: (mensaje: string) => void }) {
  const empleado = useQuery({
    queryKey: ['empleados', 'detalle', props.empleadoId],
    queryFn: async () => (await api.get<DetalleEmpleado>(`/empleados/${props.empleadoId}`)).data,
    gcTime: 0,
  });
  const guardando = useIsMutating({ mutationKey: CLAVE_EDICION }) > 0;
  const errorCarga = empleado.error ? leerErrorApi(empleado.error) : null;

  return (
    <Modal titulo={<>Editar empleado <Sutil>(MOD-09)</Sutil></>} alCerrar={props.alCerrar} ocupado={guardando}>
      {empleado.isPending && <Cargando />}
      {errorCarga && <Mensaje tono="error">{errorCarga.mensaje}</Mensaje>}
      {empleado.data ? (
        <FormularioEdicion empleado={empleado.data} alCerrar={props.alCerrar} alGuardar={props.alGuardar} />
      ) : (
        <Acciones>
          <Button type="button" variant="outline" onClick={props.alCerrar}>
            Cancelar
          </Button>
        </Acciones>
      )}
    </Modal>
  );
}

function FormularioEdicion(props: { empleado: DetalleEmpleado; alCerrar: () => void; alGuardar: (mensaje: string) => void }) {
  const { empleado } = props;
  const [datos, setDatos] = useState({
    direccion: empleado.direccion,
    telefono: empleado.telefono,
    cargo: empleado.cargo,
    sueldo: empleado.sueldo === null ? '' : String(empleado.sueldo),
  });
  const consultas = useQueryClient();

  // BTN-01: pasos 10 a 14; el backend valida MSG-85 y MSG-87.
  const edicion = useMutation({
    mutationKey: CLAVE_EDICION,
    mutationFn: async () =>
      (await api.put<{ mensaje: string }>(`/empleados/${empleado.id}`, { ...datos, version: empleado.version })).data,
    onSuccess: async (r) => {
      await consultas.invalidateQueries({ queryKey: ['empleados'] });
      props.alGuardar(r.mensaje);
    },
  });
  const guardando = edicion.isPending;
  const error = edicion.error ? leerErrorApi(edicion.error) : null;
  const invalido = (campo: string) => error?.campo === campo;

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    edicion.mutate();
  };

  const editables: Array<{ clave: keyof typeof datos; etiqueta: string; codigo: string; tipo?: string }> = [
    { clave: 'direccion', etiqueta: 'Dirección', codigo: 'INP-51' },
    { clave: 'telefono', etiqueta: 'Teléfono', codigo: 'INP-52' },
    { clave: 'cargo', etiqueta: 'Cargo', codigo: 'INP-53' },
    { clave: 'sueldo', etiqueta: 'Sueldo (S/)', codigo: 'INP-54', tipo: 'number' },
  ];

  return (
    <form className="flex flex-col gap-4" onSubmit={guardar} noValidate>
      <div className="grid items-start gap-field sm:grid-cols-2">
        {/* INP-49, INP-50 y SEL-16 en solo lectura: el rol se cambia en Gestión de Permisos (EDU-0008). */}
        <Campo etiqueta={<>Nombre completo <Sutil>(INP-49)</Sutil></>}>
          <Input value={empleado.nombreCompleto} disabled />
        </Campo>
        <Campo etiqueta={<>DNI <Sutil>(INP-50)</Sutil></>}>
          <Input value={empleado.dni} disabled />
        </Campo>
        <Campo etiqueta={<>Rol <Sutil>(SEL-16)</Sutil></>}>
          <Input value={ROLES[empleado.rol] ?? empleado.rol} disabled />
        </Campo>
        {editables.map((c) => (
          <Campo key={c.clave} etiqueta={<>{c.etiqueta} <Sutil>({c.codigo})</Sutil></>}>
            <Input
              type={c.tipo ?? 'text'}
              inputMode={c.clave === 'telefono' ? 'numeric' : undefined}
              min={c.tipo === 'number' ? 0 : undefined}
              step={c.tipo === 'number' ? '0.01' : undefined}
              value={datos[c.clave]}
              onChange={(e) => setDatos((d) => ({ ...d, [c.clave]: e.target.value }))}
              aria-invalid={invalido(c.clave)}
              disabled={guardando}
            />
          </Campo>
        ))}
      </div>

      {error && <Mensaje tono="error">{error.mensaje}</Mensaje>}

      <Acciones>
        <Button type="button" variant="outline" onClick={props.alCerrar} disabled={guardando}>
          Cancelar
        </Button>
        <Button type="submit" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </Button>
      </Acciones>
    </form>
  );
}
