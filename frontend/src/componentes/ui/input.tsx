import * as React from 'react';
import { cn } from '@/lib/utils';

// Alto 36px, padding 12px y borde --input (DESIGN.md §4); el error usa --destructive-text.
const estiloCampo =
  'w-full min-w-0 rounded-md border border-input bg-transparent px-3 text-sm text-foreground outline-none transition-[border-color,box-shadow] duration-[120ms] ease-out placeholder:text-muted-foreground focus-visible:border-link focus-visible:ring-[3px] focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive-text aria-invalid:ring-destructive-text/20';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(({ className, type, ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    data-slot="input"
    className={cn(
      estiloCampo,
      'h-9 file:border-0 file:bg-transparent file:text-sm file:font-medium [&::-webkit-search-cancel-button]:appearance-none',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export { estiloCampo, Input };
