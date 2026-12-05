import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Alert } from '@/componentes/ui/alert';
import { cn } from '@/lib/utils';

const TONOS = {
  exito: { variant: 'success', Icono: CircleCheck, rol: 'status' },
  error: { variant: 'destructive', Icono: CircleAlert, rol: 'alert' },
  alerta: { variant: 'warning', Icono: TriangleAlert, rol: 'alert' },
  info: { variant: 'information', Icono: Info, rol: 'status' },
} as const;

// Resultado de una operación o aviso de la pantalla; el texto llega ya redactado.
export function Mensaje({ tono, className, children }: { tono: keyof typeof TONOS; className?: string; children: ReactNode }) {
  const { variant, Icono, rol } = TONOS[tono];
  return (
    // D18: el aviso entra con opacidad y 4 px; con movimiento reducido, solo opacidad.
    <Alert variant={variant} role={rol} className={cn('animate-in fade-in-0 slide-in-from-bottom-1 duration-base ease-out', className)}>
      <Icono aria-hidden="true" />
      <div className="col-start-2">{children}</div>
    </Alert>
  );
}
