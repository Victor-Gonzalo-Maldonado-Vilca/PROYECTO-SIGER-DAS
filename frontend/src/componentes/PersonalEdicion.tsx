import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Campo } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { Cargando, Sutil } from '@/componentes/PersonalSutil';
import { FormSheet } from '@/componentes/SidePanel';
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

type Editables = { direccion: string; telefono: string; cargo: string; sueldo: string };

const EDITABLES: Array<{ clave: keyof Editables; etiqueta: string; codigo: string; tipo?: string }> = [
  { clave: 'direccion', etiqueta: 'Dirección', codigo: 'INP-51' },
  { clave: 'telefono', etiqueta: 'Teléfono', codigo: 'INP-52' },
  { clave: 'cargo', etiqueta: 'Cargo', codigo: 'INP-53' },
  { clave: 'sueldo', etiqueta: 'Sueldo (S/)', codigo: 'INP-54', tipo: 'number' },
];

// MOD-09 (ILA-0029): panel lateral que carga el empleado y habilita el envío solo cuando hay datos.
export function EdicionEmpleado(props: { empleadoId: number; alCerrar: () => void; alGuardar: (mensaje: string) => void }) {
  // Solo se guardan los campos tocados; el resto se deriva del empleado cargado.
  const [cambios, setCambios] = useState<Partial<Editables>>({});
  const consultas = useQueryClient();
  const empleado = useQuery({
    queryKey: ['empleados', 'detalle', props.empleadoId],
    queryFn: async () => (await api.get<DetalleEmpleado>(`/empleados/${props.empleadoId}`)).data,
    gcTime: 0,
  });
  const base = empleado.data;
  const datos: Editables | null = base
    ? {
        direccion: base.direccion,
        telefono: base.telefono,
        cargo: base.cargo,
        sueldo: base.sueldo === null ? '' : String(base.sueldo),
        ...cambios,
      }
    : null;

  // BTN-01: pasos 10 a 14; el backend valida MSG-85 y MSG-87.
  const edicion = useMutation({
    mutationFn: async () =>
      base && datos ? (await api.put<{ mensaje: string }>(`/empleados/${base.id}`, { ...datos, version: base.version })).data : null,
    onSuccess: async (r) => {
      await consultas.invalidateQueries({ queryKey: ['empleados'] });
      if (r) props.alGuardar(r.mensaje);
    },
  });
  const guardando = edicion.isPending;
  const error = edicion.error ? leerErrorApi(edicion.error) : null;
  const errorCarga = empleado.error ? leerErrorApi(empleado.error) : null;
  const invalido = (campo: string) => error?.campo === campo;

  return (
    <FormSheet
      abierto
      titulo="Editar empleado"
      descripcion={base ? `${base.codigo}, ${base.nombreCompleto}` : undefined}
      alCerrar={props.alCerrar}
      alEnviar={() => edicion.mutate()}
      etiquetaEnviar="Guardar cambios"
      ocupado={guardando}
      enviarDeshabilitado={!datos}
    >
      {empleado.isPending && <Cargando />}
      {errorCarga && <Mensaje tono="error">{errorCarga.mensaje}</Mensaje>}
      {base && datos && (
        <div className="flex flex-col gap-field">
          {/* INP-49, INP-50 y SEL-16 en solo lectura: el rol se cambia en Gestión de Permisos (EDU-0008). */}
          <Campo etiqueta={<>Nombre completo <Sutil>(INP-49)</Sutil></>}>
            <Input value={base.nombreCompleto} disabled />
          </Campo>
          <Campo etiqueta={<>DNI <Sutil>(INP-50)</Sutil></>}>
            <Input value={base.dni} disabled />
          </Campo>
          <Campo etiqueta={<>Rol <Sutil>(SEL-16)</Sutil></>}>
            <Input value={ROLES[base.rol] ?? base.rol} disabled />
          </Campo>
          {EDITABLES.map((c) => (
            <Campo key={c.clave} etiqueta={<>{c.etiqueta} <Sutil>({c.codigo})</Sutil></>}>
              <Input
                type={c.tipo ?? 'text'}
                inputMode={c.clave === 'telefono' ? 'numeric' : undefined}
                min={c.tipo === 'number' ? 0 : undefined}
                step={c.tipo === 'number' ? '0.01' : undefined}
                value={datos[c.clave]}
                onChange={(e) => setCambios((d) => ({ ...d, [c.clave]: e.target.value }))}
                aria-invalid={invalido(c.clave)}
                disabled={guardando}
              />
            </Campo>
          ))}
          {error && <Mensaje tono="error">{error.mensaje}</Mensaje>}
        </div>
      )}
    </FormSheet>
  );
}
