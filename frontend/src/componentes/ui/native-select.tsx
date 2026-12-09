import { ChevronDownIcon } from 'lucide-react';
import * as React from 'react';
import { estiloCampo } from '@/componentes/ui/input';
import { cn } from '@/lib/utils';

// Select nativo con el mismo aspecto que Input: conserva el teclado del sistema y el valor en formularios.
const NativeSelect = React.forwardRef<HTMLSelectElement, React.ComponentProps<'select'>>(({ className, ...props }, ref) => (
  <div data-slot="native-select-wrapper" className={cn('relative min-w-0', className)}>
    <select
      ref={ref}
      data-slot="native-select"
      className={cn(estiloCampo, 'h-9 cursor-pointer appearance-none bg-card pr-8 dark:bg-transparent [&>option]:bg-popover')}
      {...props}
    />
    <ChevronDownIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
  </div>
));
NativeSelect.displayName = 'NativeSelect';

export { NativeSelect };
