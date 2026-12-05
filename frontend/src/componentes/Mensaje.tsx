import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Alert } from '@/componentes/ui/alert';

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
    <Alert variant={variant} role={rol} className={className}>
      <Icono aria-hidden="true" />
      <div className="col-start-2">{children}</div>
    </Alert>
  );
}
