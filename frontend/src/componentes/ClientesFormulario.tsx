import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { Campo, REJILLA } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { Acciones, SUPERFICIE, TituloSeccion } from '@/componentes/Panel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import type { ErrorApi } from '../api/cliente';
import type { Cliente } from '../tipos';

export const VACIO = { tipoDocumento: 'DNI', numeroDocumento: '', nombre: '', telefono: '', correo: '', direccion: '' };
export type Formulario = typeof VACIO;

const opcional = <span className="font-normal text-muted-foreground">(opcional)</span>;

interface Props {
  editando: Cliente | null;
  form: Formulario;
  setForm: Dispatch<SetStateAction<Formulario>>;
  error: ErrorApi | null;
  guardando: boolean;
  guardar: (e: FormEvent) => void;
  cancelar: () => void;
}

// INT-050 / INT-052: registro (CU-CLI-01) y edición (CU-CLI-03).
export function FormularioCliente({ editando, form, setForm, error, guardando, guardar, cancelar }: Props) {
  const esRuc = form.tipoDocumento === 'RUC';
  const sinDocumentoPrevio = editando !== null && editando.numeroDocumento === null;

  return (
    <form className={SUPERFICIE} onSubmit={guardar} noValidate>
      <TituloSeccion>{editando ? `Editar cliente ${editando.nombre}` : 'Nuevo cliente'}</TituloSeccion>
      {sinDocumentoPrevio && (
        <Mensaje tono="info">
          Este cliente se registró en el taller sin documento. Complete su DNI o RUC para poder venderle una moto o
          emitirle un comprobante.
        </Mensaje>
      )}
      <div className={REJILLA}>
        <Campo etiqueta="Tipo de documento">
          <NativeSelect
            value={form.tipoDocumento}
            onChange={(e) => setForm({ ...form, tipoDocumento: e.target.value })}
            aria-invalid={error?.campo === 'tipoDocumento'}
          >
            <option value="DNI">DNI (persona natural)</option>
            <option value="RUC">RUC (persona jurídica)</option>
          </NativeSelect>
        </Campo>
        <Campo etiqueta="N.° de documento">
          <Input
            inputMode="numeric"
            maxLength={11}
            placeholder={esRuc ? '11 dígitos' : '8 dígitos'}
            value={form.numeroDocumento}
            onChange={(e) => setForm({ ...form, numeroDocumento: e.target.value })}
            aria-invalid={error?.campo === 'numeroDocumento'}
          />
        </Campo>
        <Campo etiqueta={esRuc ? 'Razón social' : 'Nombres y apellidos'}>
          <Input
            maxLength={150}
            value={form.nombre}
            onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            aria-invalid={error?.campo === 'nombre'}
          />
        </Campo>
        <Campo etiqueta={<>Teléfono / celular {opcional}</>}>
          <Input
            inputMode="tel"
            placeholder="9XXXXXXXX"
            value={form.telefono}
            onChange={(e) => setForm({ ...form, telefono: e.target.value })}
            aria-invalid={error?.campo === 'telefono'}
          />
        </Campo>
        <Campo etiqueta={<>Correo electrónico {opcional}</>}>
          <Input
            type="email"
            maxLength={100}
            value={form.correo}
            onChange={(e) => setForm({ ...form, correo: e.target.value })}
            aria-invalid={error?.campo === 'correo'}
          />
        </Campo>
        <Campo etiqueta={<>{esRuc ? 'Dirección fiscal' : 'Dirección domiciliaria'} {opcional}</>}>
          <Input
            maxLength={200}
            value={form.direccion}
            onChange={(e) => setForm({ ...form, direccion: e.target.value })}
            aria-invalid={error?.campo === 'direccion'}
          />
        </Campo>
      </div>
      {error && (
        <Mensaje tono="error">
          {error.codigo && <strong>{error.codigo}: </strong>}
          {error.mensaje}
        </Mensaje>
      )}
      <Acciones>
        <Button type="button" variant="outline" onClick={cancelar} disabled={guardando}>
          Cancelar
        </Button>
        <Button type="submit" disabled={guardando}>
          {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Guardar'}
        </Button>
      </Acciones>
    </form>
  );
}
