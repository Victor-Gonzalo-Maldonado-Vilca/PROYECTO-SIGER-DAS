import { Campo } from '@/componentes/Campo';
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
  const msg = (campo: keyof FormularioTipo) => (error?.campo === campo ? error.mensaje : undefined);
  const control = (campo: keyof FormularioTipo) => ({
    value: form[campo],
    onChange: (e: { target: { value: string } }) => cambiar(campo, e.target.value),
  });

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Campo id="tipo-nombre" etiqueta="Nombre" error={msg('nombre')}>
        <Input maxLength={80} {...control('nombre')} />
      </Campo>
      <Campo id="tipo-estado" etiqueta="Estado" error={msg('estado')}>
        <NativeSelect {...control('estado')}>
          <option value="">Seleccione un estado…</option>
          <option value="ACTIVO">Activo</option>
          <option value="INACTIVO">Inactivo</option>
        </NativeSelect>
      </Campo>
      <Campo id="tipo-descripcion" etiqueta="Descripción (opcional)" error={msg('descripcion')} className="sm:col-span-2">
        <Textarea rows={2} maxLength={300} {...control('descripcion')} />
      </Campo>
    </div>
  );
}
