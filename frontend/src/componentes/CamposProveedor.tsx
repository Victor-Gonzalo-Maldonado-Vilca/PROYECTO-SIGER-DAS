import { Campo as Etiquetado, REJILLA } from '@/componentes/Campo';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { cn } from '@/lib/utils';
import type { ErrorApi } from '../api/cliente';
import type { Rubro } from '../tipos';

export interface FormularioProveedor {
  nombre: string;
  ruc: string;
  direccion: string;
  rubroId: string;
  contacto: string;
  telefono: string;
  correo: string;
  precioCosto: string;
  precioVenta: string;
}

type Campo = keyof FormularioProveedor;

interface Props {
  form: FormularioProveedor;
  rubros: Rubro[];
  error: ErrorApi | null;
  /** ILA-0025: nombre y RUC en solo lectura y precios visibles. */
  edicion?: boolean;
  cambiar: (campo: Campo, valor: string) => void;
}

const SOLO_LECTURA = 'read-only:bg-muted read-only:text-muted-foreground';

// INP-40 a INP-48 y SEL-15, compartidos por el registro y MOD-06 (modal).
export function CamposProveedor({ form, rubros, error, edicion = false, cambiar }: Props) {
  const control = (campo: Campo) => ({
    value: form[campo],
    onChange: (e: { target: { value: string } }) => cambiar(campo, e.target.value),
    'aria-invalid': error?.campo === campo,
  });
  const opcional = <span className="font-normal text-muted-foreground">(opcional)</span>;

  return (
    // En el modal de edición caben como máximo tres columnas.
    <div className={cn(REJILLA, edicion && 'xl:grid-cols-3')}>
      <Etiquetado etiqueta="Nombre del Proveedor">
        <Input maxLength={150} readOnly={edicion} className={SOLO_LECTURA} {...control('nombre')} />
      </Etiquetado>
      <Etiquetado etiqueta="RUC">
        <Input inputMode="numeric" maxLength={11} placeholder="11 dígitos" readOnly={edicion} className={SOLO_LECTURA} {...control('ruc')} />
      </Etiquetado>
      <Etiquetado etiqueta="Dirección">
        <Input maxLength={200} {...control('direccion')} />
      </Etiquetado>
      <Etiquetado etiqueta="Rubro">
        <NativeSelect {...control('rubroId')}>
          <option value="">Seleccione un rubro…</option>
          {rubros.map((r) => (
            <option key={r.id} value={r.id}>
              {r.nombre}
            </option>
          ))}
        </NativeSelect>
      </Etiquetado>
      <Etiquetado etiqueta="Nombre de Contacto">
        <Input maxLength={100} {...control('contacto')} />
      </Etiquetado>
      <Etiquetado etiqueta={<>Teléfono de Contacto {opcional}</>}>
        <Input inputMode="tel" maxLength={20} {...control('telefono')} />
      </Etiquetado>
      <Etiquetado etiqueta={<>Correo Electrónico de Contacto {opcional}</>}>
        <Input type="email" maxLength={100} {...control('correo')} />
      </Etiquetado>
      {edicion && (
        <>
          <Etiquetado etiqueta={<>Precio de Costo (S/) {opcional}</>}>
            <Input inputMode="decimal" {...control('precioCosto')} />
          </Etiquetado>
          <Etiquetado etiqueta={<>Precio de Venta (S/) {opcional}</>}>
            <Input inputMode="decimal" {...control('precioVenta')} />
          </Etiquetado>
        </>
      )}
    </div>
  );
}
