import { Campo } from '@/componentes/Campo';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import type { ErrorApi } from '../api/cliente';
import type { AreaNegocio, CategoriaGasto } from '../tipos';

export interface FormularioGasto {
  concepto: string;
  monto: string;
  fecha: string;
  categoriaId: string;
  areaId: string;
}

interface Props {
  form: FormularioGasto;
  categorias: CategoriaGasto[];
  areas: AreaNegocio[];
  error: ErrorApi | null;
  cambiar: (campo: keyof FormularioGasto, valor: string) => void;
}

// INP-26, INP-27, INP-28, SEL-12 y el área opcional, compartidos por el registro y la edición en el panel lateral.
export function CamposGasto({ form, categorias, areas, error, cambiar }: Props) {
  const control = (campo: keyof FormularioGasto) => ({
    value: form[campo],
    onChange: (e: { target: { value: string } }) => cambiar(campo, e.target.value),
    'aria-invalid': error?.campo === campo,
  });

  return (
    <div className="flex flex-col gap-field">
      <Campo etiqueta="Concepto">
        <Input maxLength={200} {...control('concepto')} />
      </Campo>
      <Campo etiqueta="Monto (S/)">
        <Input inputMode="decimal" {...control('monto')} />
      </Campo>
      <Campo etiqueta="Fecha">
        <Input type="date" {...control('fecha')} />
      </Campo>
      <Campo etiqueta="Categoría">
        <NativeSelect {...control('categoriaId')}>
          <option value="">Seleccione una categoría…</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </NativeSelect>
      </Campo>
      <Campo etiqueta="Área (opcional)">
        <NativeSelect {...control('areaId')}>
          <option value="">Gasto general</option>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nombre}
            </option>
          ))}
        </NativeSelect>
      </Campo>
    </div>
  );
}
