import { Campo, REJILLA } from '@/componentes/Campo';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Textarea } from '@/componentes/ui/textarea';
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
  const control = (campo: keyof FormularioTipo) => ({
    value: form[campo],
    onChange: (e: { target: { value: string } }) => cambiar(campo, e.target.value),
    'aria-invalid': error?.campo === campo,
  });

  return (
    <>
      <div className={REJILLA}>
        <Campo etiqueta="Nombre">
          <Input maxLength={80} {...control('nombre')} />
        </Campo>
        <Campo etiqueta="Estado">
          <NativeSelect {...control('estado')}>
            <option value="">Seleccione un estado…</option>
            <option value="ACTIVO">Activo</option>
            <option value="INACTIVO">Inactivo</option>
          </NativeSelect>
        </Campo>
      </div>
      <Campo
        etiqueta={
          <>
            Descripción <span className="font-normal text-muted-foreground">(opcional)</span>
          </>
        }
      >
        <Textarea rows={2} maxLength={300} {...control('descripcion')} />
      </Campo>
    </>
  );
}
