import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/lib/utils';

// Avisos con los tonos de estado: fondo pastel y texto del mismo tono (DESIGN.md §2).
const alertVariants = cva(
  'relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-md px-3 py-2.5 text-sm has-[>svg]:grid-cols-[16px_1fr] has-[>svg]:gap-x-2.5 [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:text-current',
  {
    variants: {
      variant: {
        info: 'bg-tono-azul text-tono-azul-texto',
        exito: 'bg-tono-verde text-tono-verde-texto',
        aviso: 'bg-tono-amarillo text-tono-amarillo-texto',
        error: 'bg-tono-rojo text-tono-rojo-texto',
        neutro: 'border bg-muted text-muted-foreground',
      },
    },
    defaultVariants: { variant: 'info' },
  },
);

function Alert({ className, variant, ...props }: React.ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
  return <div data-slot="alert" className={cn(alertVariants({ variant }), className)} {...props} />;
}

function AlertTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="alert-title" className={cn('col-start-2 font-medium', className)} {...props} />;
}

function AlertDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="alert-description" className={cn('col-start-2 [&_p]:leading-5', className)} {...props} />;
}

export { Alert, AlertDescription, AlertTitle };
