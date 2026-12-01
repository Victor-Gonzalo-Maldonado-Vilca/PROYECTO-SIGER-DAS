import type { ErrorApi } from '../api/cliente';
import type { CategoriaGasto } from '../tipos';

export interface FormularioGasto {
  concepto: string;
  monto: string;
  fecha: string;
  categoriaId: string;
}

interface Props {
  form: FormularioGasto;
  categorias: CategoriaGasto[];
  error: ErrorApi | null;
  cambiar: (campo: keyof FormularioGasto, valor: string) => void;
}

// INP-26, INP-27, INP-28 y SEL-12, compartidos por el registro y MOD-18 (modal).
export function CamposGasto({ form, categorias, error, cambiar }: Props) {
  const clase = (campo: keyof FormularioGasto) => (error?.campo === campo ? 'invalido' : '');
  const control = (campo: keyof FormularioGasto) => ({
    value: form[campo],
    onChange: (e: { target: { value: string } }) => cambiar(campo, e.target.value),
    'aria-invalid': error?.campo === campo,
  });

  return (
    <div className="rejilla">
      <label className={clase('concepto')}>
        Concepto
        <input maxLength={200} {...control('concepto')} />
      </label>
      <label className={clase('monto')}>
        Monto (S/)
        <input inputMode="decimal" {...control('monto')} />
      </label>
      <label className={clase('fecha')}>
        Fecha
        <input type="date" {...control('fecha')} />
      </label>
      <label className={clase('categoriaId')}>
        Categoría
        <select {...control('categoriaId')}>
          <option value="">Seleccione una categoría…</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
