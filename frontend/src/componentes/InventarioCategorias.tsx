import { Pencil, Tags, Trash2 } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import { Campo } from '@/componentes/Campo';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { conSub, MensajeError, Opcional, TIPOS } from '@/componentes/InventarioComun';
import { RowActions } from '@/componentes/RowActions';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import type { ErrorApi } from '../api/cliente';
import type { Categoria } from '../tipos';

export const CATEGORIA_VACIA = {
  nombre: '',
  tipo: '',
  subcategoria: '',
  descripcion: '',
};

// INT-035: campos de alta y edición de categorías (CU-INV-01 y CU-INV-02); el panel lateral aporta el envío.
export function FormularioCategoria({
  form, setForm, error,
}: {
  form: typeof CATEGORIA_VACIA;
  setForm: Dispatch<SetStateAction<typeof CATEGORIA_VACIA>>;
  error: ErrorApi | null;
}) {
  const invalido = (campo: string) => error?.campo === campo;

  return (
    <>
      <div className="flex flex-col gap-field">
        <Campo etiqueta="Nombre">
          <Input
            maxLength={80}
            value={form.nombre}
            onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            aria-invalid={invalido('nombre')}
          />
        </Campo>
        <Campo etiqueta="Tipo">
          <NativeSelect
            value={form.tipo}
            onChange={(e) =>
              // 4.a / 5.a: al pasar a Motos o Servicios se limpia la subcategoría
              setForm({ ...form, tipo: e.target.value, subcategoria: conSub(e.target.value) ? form.subcategoria : '' })
            }
            aria-invalid={invalido('tipo')}
          >
            <option value="">Seleccione…</option>
            {Object.entries(TIPOS).map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </NativeSelect>
        </Campo>
        {conSub(form.tipo) && (
          <Campo etiqueta="Subcategoría">
            <NativeSelect
              value={form.subcategoria}
              onChange={(e) => setForm({ ...form, subcategoria: e.target.value })}
              aria-invalid={invalido('subcategoria')}
            >
              <option value="">Seleccione…</option>
              <option value="REPUESTO">Repuesto</option>
              <option value="ACCESORIO">Accesorio</option>
            </NativeSelect>
          </Campo>
        )}
        <Campo etiqueta={<>Descripción <Opcional /></>}>
          <Input maxLength={300} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
        </Campo>
      </div>
      <MensajeError error={error} />
    </>
  );
}

export function ListadoCategorias({
  categorias, esAdmin, formularioAbierto, editar, eliminar, crear,
}: {
  categorias: Categoria[];
  esAdmin: boolean;
  formularioAbierto: boolean;
  editar: (c: Categoria) => void;
  eliminar: (c: Categoria) => void;
  crear: () => void;
}) {
  const columnas: Columna<Categoria>[] = [
    { id: 'nombre', header: 'Nombre', accessorFn: (c) => c.nombre },
    { id: 'tipo', header: 'Tipo', accessorFn: (c) => TIPOS[c.tipo] },
    {
      id: 'subcategoria',
      header: 'Subcategoría',
      accessorFn: (c) => (c.subcategoria === 'REPUESTO' ? 'Repuesto' : c.subcategoria === 'ACCESORIO' ? 'Accesorio' : '—'),
    },
    { id: 'descripcion', header: 'Descripción', accessorFn: (c) => c.descripcion ?? '—', meta: { clase: 'min-w-60 whitespace-normal' } },
    { id: 'productos', header: 'Productos', accessorFn: (c) => c.productos, sortingFn: 'basic', meta: { numerica: true } },
  ];
  if (esAdmin) {
    columnas.push({
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: c } }) => (
        <RowActions
          etiqueta={c.nombre}
          acciones={[
            { etiqueta: 'Editar', Icono: Pencil, deshabilitada: formularioAbierto, alSeleccionar: () => editar(c) },
            { etiqueta: 'Eliminar', Icono: Trash2, destructiva: true, alSeleccionar: () => eliminar(c) },
          ]}
        />
      ),
    });
  }

  return (
    <DataTable
      columnas={columnas}
      datos={categorias}
      idDeFila={(c) => String(c.id)}
      vacio="No hay categorías registradas."
      IconoVacio={Tags}
      accionVacia={
        esAdmin ? (
          <Button type="button" onClick={crear}>
            Nueva categoría
          </Button>
        ) : undefined
      }
    />
  );
}
