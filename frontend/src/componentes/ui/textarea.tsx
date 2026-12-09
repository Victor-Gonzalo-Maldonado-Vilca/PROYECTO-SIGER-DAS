import * as React from 'react';
import { cn } from '@/lib/utils';
import { estiloCampo } from './input';

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<'textarea'>>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    data-slot="textarea"
    className={cn(estiloCampo, 'field-sizing-content min-h-20 py-2', className)}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export { Textarea };
