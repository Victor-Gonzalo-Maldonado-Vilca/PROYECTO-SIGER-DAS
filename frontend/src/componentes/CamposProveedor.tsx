import { Campo } from '@/componentes/Campo';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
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

type Campos = keyof FormularioProveedor;

interface Props {
  form: FormularioProveedor;
  rubros: Rubro[];
  error: ErrorApi | null;
  /** ILA-0025: nombre y RUC en solo lectura y precios visibles. */
  edicion?: boolean;
  cambiar: (campo: Campos, valor: string) => void;
}

// INP-40 a INP-48 y SEL-15, compartidos por el registro y MOD-06 (modal).
export function CamposProveedor({ form, rubros, error, edicion = false, cambiar }: Props) {
  const control = (campo: Campos) => ({
    value: form[campo],
    onChange: (e: { target: { value: string } }) => cambiar(campo, e.target.value),
  });
  // El mensaje del backend se muestra bajo el campo al que pertenece.
  const msg = (campo: Campos) => (error?.campo === campo ? error.mensaje : undefined);

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Campo id="proveedor-nombre" etiqueta="Nombre del Proveedor" error={msg('nombre')}>
        <Input maxLength={150} readOnly={edicion} {...control('nombre')} />
      </Campo>
      <Campo id="proveedor-ruc" etiqueta="RUC" error={msg('ruc')}>
        <Input inputMode="numeric" maxLength={11} placeholder="11 dígitos" readOnly={edicion} {...control('ruc')} />
      </Campo>
      <Campo id="proveedor-direccion" etiqueta="Dirección" error={msg('direccion')}>
        <Input maxLength={200} {...control('direccion')} />
      </Campo>
      <Campo id="proveedor-rubro" etiqueta="Rubro" error={msg('rubroId')}>
        <NativeSelect {...control('rubroId')}>
          <option value="">Seleccione un rubro…</option>
          {rubros.map((r) => (
            <option key={r.id} value={r.id}>
              {r.nombre}
            </option>
          ))}
        </NativeSelect>
      </Campo>
      <Campo id="proveedor-contacto" etiqueta="Nombre de Contacto" error={msg('contacto')}>
        <Input maxLength={100} {...control('contacto')} />
      </Campo>
      <Campo id="proveedor-telefono" etiqueta="Teléfono de Contacto (opcional)" error={msg('telefono')}>
        <Input inputMode="tel" maxLength={20} {...control('telefono')} />
      </Campo>
      <Campo id="proveedor-correo" etiqueta="Correo Electrónico de Contacto (opcional)" error={msg('correo')}>
        <Input type="email" maxLength={100} {...control('correo')} />
      </Campo>
      {edicion && (
        <>
          <Campo id="proveedor-costo" etiqueta="Precio de Costo (S/) (opcional)" error={msg('precioCosto')}>
            <Input inputMode="decimal" {...control('precioCosto')} />
          </Campo>
          <Campo id="proveedor-venta" etiqueta="Precio de Venta (S/) (opcional)" error={msg('precioVenta')}>
            <Input inputMode="decimal" {...control('precioVenta')} />
          </Campo>
        </>
      )}
    </div>
  );
}
