import type { ErrorApi } from '../api/cliente';

export interface FormularioTipo {
  nombre: string;
  descripcion: string;
  estado: string;
}

interface Props {
  form: FormularioTipo;
  error: ErrorApi | null;
  cambiar: (campo: keyof FormularioTipo, valor: string) => void;
}

// INP-10, INP-11 y SEL-06, compartidos por el registro y la edición.
export function CamposTipoTransaccion({ form, error, cambiar }: Props) {
  const clase = (campo: keyof FormularioTipo) => (error?.campo === campo ? 'invalido' : '');
  const control = (campo: keyof FormularioTipo) => ({
    value: form[campo],
    onChange: (e: { target: { value: string } }) => cambiar(campo, e.target.value),
    'aria-invalid': error?.campo === campo,
  });

  return (
    <>
      <div className="rejilla">
        <label className={clase('nombre')}>
          Nombre
          <input maxLength={80} {...control('nombre')} />
        </label>
        <label className={clase('estado')}>
          Estado
          <select {...control('estado')}>
            <option value="">Seleccione un estado…</option>
            <option value="ACTIVO">Activo</option>
            <option value="INACTIVO">Inactivo</option>
          </select>
        </label>
      </div>
      <label className={`ancho ${clase('descripcion')}`}>
        <span>
          Descripción <span className="sutil">(opcional)</span>
        </span>
        <textarea rows={2} maxLength={300} {...control('descripcion')} />
      </label>
    </>
  );
}
