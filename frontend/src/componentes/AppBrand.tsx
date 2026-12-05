import { MARCA } from '@/config/marca';
import { cn } from '@/lib/utils';

interface Props {
  variante?: 'completa' | 'compacta';
  className?: string;
}

export function AppBrand({ variante = 'completa', className }: Props) {
  const { Icono, nombre, descripcion } = MARCA;
  const compacta = variante === 'compacta';
  return (
    <div data-slot="app-brand" className={cn('flex items-center gap-2', className)}>
      <Icono aria-hidden="true" className="size-6 shrink-0" />
      <span className={cn('flex min-w-0 flex-col text-left', compacta && 'sr-only')}>
        <span className="text-base font-semibold tracking-wide">{nombre}</span>
        {!compacta && <span className="text-xs opacity-80">{descripcion}</span>}
      </span>
    </div>
  );
}
