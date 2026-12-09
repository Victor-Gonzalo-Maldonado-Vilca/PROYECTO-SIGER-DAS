import { useId } from 'react';
import type { ErrorApi } from '../api/cliente';
import type { AreaNegocio, CategoriaGasto } from '../tipos';
import { Campo } from '@/componentes/Campo';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';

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

const CAMPOS: ReadonlyArray<string> = ['concepto', 'monto', 'fecha', 'categoriaId', 'areaId'];

// Un error con campo del formulario se muestra junto al control; los demás los muestra la pantalla.
export const errorEnCampo = (error: ErrorApi | null) => Boolean(error?.campo && CAMPOS.includes(error.campo));

// INP-26, INP-27, INP-28, SEL-12 y el área opcional, compartidos por el registro y MOD-18 (modal).
export function CamposGasto({ form, categorias, areas, error, cambiar }: Props) {
  const base = useId();
  const mensaje = (campo: keyof FormularioGasto) => (error?.campo === campo ? error.mensaje : undefined);
  const control = (campo: keyof FormularioGasto) => ({
    value: form[campo],
    onChange: (e: { target: { value: string } }) => cambiar(campo, e.target.value),
  });

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Campo id={`${base}-concepto`} etiqueta="Concepto" error={mensaje('concepto')}>
        <Input maxLength={200} {...control('concepto')} />
      </Campo>
      <Campo id={`${base}-monto`} etiqueta="Monto (S/)" error={mensaje('monto')}>
        <Input inputMode="decimal" className="tabular-nums" {...control('monto')} />
      </Campo>
      <Campo id={`${base}-fecha`} etiqueta="Fecha" error={mensaje('fecha')}>
        <Input type="date" {...control('fecha')} />
      </Campo>
      <Campo id={`${base}-categoria`} etiqueta="Categoría" error={mensaje('categoriaId')}>
        <NativeSelect {...control('categoriaId')}>
          <option value="">Seleccione una categoría…</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </NativeSelect>
      </Campo>
      <Campo id={`${base}-area`} etiqueta="Área (opcional)" error={mensaje('areaId')}>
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
