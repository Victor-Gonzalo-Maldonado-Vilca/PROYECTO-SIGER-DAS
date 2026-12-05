import { Eye, Pencil, Trash2 } from 'lucide-react';
import type { Columna } from '@/componentes/DataTable';
import { ROLES, type FilaPerfil } from '@/componentes/PerfilesComun';
import { RowActions } from '@/componentes/RowActions';
import { Codigo, DosLineas } from '@/componentes/celdas';

interface Opciones {
  nombreModulo: (codigo: string) => string;
  alVer: (p: FilaPerfil) => void;
  alEditar: (p: FilaPerfil) => void;
  alEliminar: (p: FilaPerfil) => void;
  // La verificación previa de BTN-49 deshabilita la baja mientras corre.
  verificando: boolean;
}

// TBL-26: la descripción del perfil va como texto secundario bajo el nombre.
export const columnasPerfiles = ({ nombreModulo, alVer, alEditar, alEliminar, verificando }: Opciones): Columna<FilaPerfil>[] => [
  { id: 'codigo', header: 'Código', accessorFn: (p) => p.codigo, cell: ({ row }) => <Codigo>{row.original.codigo}</Codigo> },
  {
    id: 'nombre',
    header: 'Nombre del perfil',
    accessorFn: (p) => p.nombre,
    cell: ({ row: { original: p } }) => <DosLineas principal={p.nombre} secundario={p.descripcion ?? undefined} />,
  },
  { id: 'rol', header: 'Rol asociado', accessorFn: (p) => ROLES[p.rol] },
  {
    id: 'modulos',
    header: 'Módulos habilitados',
    accessorFn: (p) => p.modulos.map(nombreModulo).join(', '),
    meta: { clase: 'min-w-64 whitespace-normal' },
  },
  {
    id: 'acciones',
    header: () => <span className="sr-only">Acciones</span>,
    enableSorting: false,
    cell: ({ row: { original: p } }) => (
      <RowActions
        etiqueta={p.nombre}
        acciones={[
          // BTN-47
          { etiqueta: 'Ver detalle', Icono: Eye, alSeleccionar: () => alVer(p) },
          // BTN-48
          { etiqueta: 'Editar', Icono: Pencil, alSeleccionar: () => alEditar(p) },
          // BTN-49
          { etiqueta: 'Eliminar', Icono: Trash2, destructiva: true, deshabilitada: verificando, alSeleccionar: () => alEliminar(p) },
        ]}
      />
    ),
  },
];
