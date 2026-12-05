import { useQuery } from '@tanstack/react-query';
import { Mensaje } from '@/componentes/Mensaje';
import { ROLES, soles, type DetalleEmpleado } from '@/componentes/PersonalEdicion';
import { Cargando } from '@/componentes/PersonalSutil';
import { Codigo } from '@/componentes/celdas';
import { DetailList, DetailSheet } from '@/componentes/SidePanel';
import { api, leerErrorApi } from '../api/cliente';

// BTN-42: MOD-08 en solo lectura dentro del panel lateral.
export function DetalleEmpleadoPanel({ empleadoId, alCerrar }: { empleadoId: number; alCerrar: () => void }) {
  const detalle = useQuery({
    queryKey: ['empleados', 'detalle', empleadoId],
    queryFn: async () => (await api.get<DetalleEmpleado>(`/empleados/${empleadoId}`)).data,
    gcTime: 0,
  });
  const error = detalle.error ? leerErrorApi(detalle.error) : null;
  const e = detalle.data;

  return (
    <DetailSheet abierto titulo="Detalle del empleado" descripcion={e?.nombreCompleto} alCerrar={alCerrar}>
      {detalle.isPending && <Cargando />}
      {error && <Mensaje tono="error">{error.mensaje}</Mensaje>}
      {e && (
        <DetailList
          datos={[
            { etiqueta: 'Código', valor: <Codigo>{e.codigo}</Codigo> },
            { etiqueta: 'Nombre completo', valor: e.nombreCompleto },
            { etiqueta: 'DNI', valor: <Codigo>{e.dni}</Codigo> },
            { etiqueta: 'Dirección', valor: e.direccion },
            { etiqueta: 'Teléfono', valor: e.telefono },
            { etiqueta: 'Cargo', valor: e.cargo },
            { etiqueta: 'Sueldo', valor: e.sueldo === null ? 'Sin sueldo vigente' : soles(e.sueldo) },
            { etiqueta: 'Rol asignado', valor: ROLES[e.rol] ?? e.rol },
          ]}
        />
      )}
    </DetailSheet>
  );
}
