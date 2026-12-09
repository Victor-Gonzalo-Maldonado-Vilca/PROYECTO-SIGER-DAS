import { FilterXIcon, SearchIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { Button } from '@/componentes/ui/button';
import { Spinner } from '@/componentes/ui/spinner';

type PropsBoton = Omit<ComponentProps<typeof Button>, 'children' | 'variant'>;

interface BotonBuscarProps extends PropsBoton {
  cargando?: boolean;
}

// BTN-13 Buscar: único estilo de filtros (S26), primario con lupa; envía el formulario salvo type="button".
export function BotonBuscar({ cargando, disabled, type = 'submit', ...props }: BotonBuscarProps) {
  return (
    <Button type={type} disabled={disabled || cargando} {...props}>
      {cargando ? <Spinner data-icon="inline-start" aria-hidden /> : <SearchIcon data-icon="inline-start" />}
      {cargando ? 'Buscando…' : 'Buscar'}
    </Button>
  );
}

// BTN-16 Limpiar filtro: mismo texto, variante e ícono en todas las pantallas (S26).
export function BotonLimpiarFiltros({ type = 'button', ...props }: PropsBoton) {
  return (
    <Button type={type} variant="ghost" {...props}>
      <FilterXIcon data-icon="inline-start" />
      Limpiar filtro
    </Button>
  );
}
