import { Pencil } from 'lucide-react';
import { Codigo } from '@/componentes/celdas';
import { DetailList, DetailSheet } from '@/componentes/SidePanel';
import { EstadoCuenta, fechaHora, type FilaCuenta } from '@/componentes/UsuariosComun';
import { Button } from '@/componentes/ui/button';

// ILA-0068: LBL-40 se alimenta de la fila elegida, sin otra consulta (ESP-0068).
export function DetalleCuenta({ cuenta, alCerrar, alEditar }: { cuenta: FilaCuenta; alCerrar: () => void; alEditar: () => void }) {
  return (
    <DetailSheet
      abierto
      titulo="Detalle de la cuenta"
      descripcion={cuenta.nombreCompleto}
      alCerrar={alCerrar}
      acciones={
        // BTN-88
        <Button type="button" variant="outline" onClick={alEditar}>
          <Pencil data-icon="inline-start" />
          Editar
        </Button>
      }
    >
      <DetailList
        datos={[
          { etiqueta: 'Nombre completo', valor: cuenta.nombreCompleto },
          { etiqueta: 'Usuario', valor: <Codigo>{cuenta.usuario}</Codigo> },
          { etiqueta: 'Perfil', valor: cuenta.perfil },
          { etiqueta: 'Estado', valor: <EstadoCuenta estado={cuenta.estado} /> },
          { etiqueta: 'Último acceso', valor: cuenta.ultimoIngreso ? fechaHora(cuenta.ultimoIngreso) : 'Nunca ha iniciado sesión' },
          { etiqueta: 'Empleado', valor: cuenta.codigoEmpleado ? <Codigo>{cuenta.codigoEmpleado}</Codigo> : 'Sin empleado vinculado' },
          ...(cuenta.fechaDesactivacion ? [{ etiqueta: 'Desactivada el', valor: fechaHora(cuenta.fechaDesactivacion) }] : []),
        ]}
      />
    </DetailSheet>
  );
}
