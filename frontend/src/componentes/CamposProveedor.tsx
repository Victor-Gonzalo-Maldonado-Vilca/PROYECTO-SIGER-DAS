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

// INP-40 a INP-48 y SEL-15, compartidos por el registro y MOD-06 (modal).
export function CamposProveedor({ form, rubros, error, edicion = false, cambiar }: Props) {
  const clase = (campo: Campo) => (error?.campo === campo ? 'invalido' : '');
  const control = (campo: Campo) => ({
    value: form[campo],
    onChange: (e: { target: { value: string } }) => cambiar(campo, e.target.value),
    'aria-invalid': error?.campo === campo,
  });
  const opcional = <span className="sutil">(opcional)</span>;

  return (
    <div className="rejilla">
      <label className={clase('nombre')}>
        Nombre del Proveedor
        <input maxLength={150} readOnly={edicion} {...control('nombre')} />
      </label>
      <label className={clase('ruc')}>
        RUC
        <input inputMode="numeric" maxLength={11} placeholder="11 dígitos" readOnly={edicion} {...control('ruc')} />
      </label>
      <label className={clase('direccion')}>
        Dirección
        <input maxLength={200} {...control('direccion')} />
      </label>
      <label className={clase('rubroId')}>
        Rubro
        <select {...control('rubroId')}>
          <option value="">Seleccione un rubro…</option>
          {rubros.map((r) => (
            <option key={r.id} value={r.id}>
              {r.nombre}
            </option>
          ))}
        </select>
      </label>
      <label className={clase('contacto')}>
        Nombre de Contacto
        <input maxLength={100} {...control('contacto')} />
      </label>
      <label className={clase('telefono')}>
        <span>Teléfono de Contacto {opcional}</span>
        <input inputMode="tel" maxLength={20} {...control('telefono')} />
      </label>
      <label className={clase('correo')}>
        <span>Correo Electrónico de Contacto {opcional}</span>
        <input type="email" maxLength={100} {...control('correo')} />
      </label>
      {edicion && (
        <>
          <label className={clase('precioCosto')}>
            <span>Precio de Costo (S/) {opcional}</span>
            <input inputMode="decimal" {...control('precioCosto')} />
          </label>
          <label className={clase('precioVenta')}>
            <span>Precio de Venta (S/) {opcional}</span>
            <input inputMode="decimal" {...control('precioVenta')} />
          </label>
        </>
      )}
    </div>
  );
}
