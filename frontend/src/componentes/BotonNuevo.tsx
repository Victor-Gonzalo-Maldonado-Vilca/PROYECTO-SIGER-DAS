import { PlusIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { Button } from '@/componentes/ui/button';

interface BotonNuevoProps extends Omit<ComponentProps<typeof Button>, 'children' | 'variant'> {
  // En minúscula: "cliente", "orden de servicio".
  entidad: string;
  femenino?: boolean;
}

// Única acción primaria de alta en el encabezado de la pantalla (S18); siempre abre un modal.
export function BotonNuevo({ entidad, femenino, ...props }: BotonNuevoProps) {
  return (
    <Button {...props}>
      <PlusIcon data-icon="inline-start" />
      {femenino ? 'Nueva' : 'Nuevo'} {entidad}
    </Button>
  );
}
