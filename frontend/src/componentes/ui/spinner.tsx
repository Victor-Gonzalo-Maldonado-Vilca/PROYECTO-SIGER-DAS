import { Loader2Icon } from 'lucide-react';
import * as React from 'react';
import { cn } from '@/lib/utils';

// Va dentro del botón junto al texto que nombra la acción ("Guardando…"); el botón se deshabilita.
function Spinner({ className, ...props }: React.ComponentProps<'svg'>) {
  return <Loader2Icon role="status" aria-label="Cargando" className={cn('size-4 animate-spin', className)} {...props} />;
}

export { Spinner };
