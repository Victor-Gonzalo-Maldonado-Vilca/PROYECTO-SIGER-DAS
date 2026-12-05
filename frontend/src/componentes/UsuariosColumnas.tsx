import { Eye, Pencil, UserX } from 'lucide-react';
import type { Columna } from '@/componentes/DataTable';
import { RowActions } from '@/componentes/RowActions';
import { Codigo, DosLineas } from '@/componentes/celdas';
import { ESTADOS, EstadoCuenta, type FilaCuenta } from '@/componentes/UsuariosComun';

interface Acciones {
  alVer: (c: FilaCuenta) => void;
  alEditar: (c: FilaCuenta) => void;
  alDesactivar: (c: FilaCuenta) => void;
}

// TBL-44: el empleado vinculado va como texto secundario bajo el nombre.
export const columnasUsuarios = ({ alVer, alEditar, alDesactivar }: Acciones): Columna<FilaCuenta>[] => [
  {
    id: 'nombreCompleto',
    header: 'Nombre completo',
    accessorFn: (c) => c.nombreCompleto,
    cell: ({ row: { original: c } }) => (
      <DosLineas principal={c.nombreCompleto} secundario={c.codigoEmpleado ? `Empleado ${c.codigoEmpleado}` : 'Sin empleado vinculado'} />
    ),
  },
  { id: 'usuario', header: 'Usuario', accessorFn: (c) => c.usuario, cell: ({ row }) => <Codigo>{row.original.usuario}</Codigo> },
  { id: 'perfil', header: 'Perfil', accessorFn: (c) => c.perfil },
  { id: 'estado', header: 'Estado', accessorFn: (c) => ESTADOS[c.estado], cell: ({ row }) => <EstadoCuenta estado={row.original.estado} /> },
  {
    id: 'acciones',
    header: () => <span className="sr-only">Acciones</span>,
    enableSorting: false,
    cell: ({ row: { original: c } }) => (
      <RowActions
        etiqueta={c.usuario}
        acciones={[
          { etiqueta: 'Ver detalle', Icono: Eye, alSeleccionar: () => alVer(c) },
          { etiqueta: 'Editar', Icono: Pencil, alSeleccionar: () => alEditar(c) },
          // BTN-91
          { etiqueta: 'Desactivar', Icono: UserX, destructiva: true, alSeleccionar: () => alDesactivar(c) },
        ]}
      />
    ),
  },
];
