import { AlertTriangleIcon, CheckCircle2Icon, InfoIcon, XCircleIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/componentes/ui/alert';

type TonoAlerta = 'info' | 'exito' | 'aviso' | 'error' | 'neutro';

const ICONOS = { info: InfoIcon, exito: CheckCircle2Icon, aviso: AlertTriangleIcon, error: XCircleIcon, neutro: InfoIcon } as const;

interface AlertaProps {
  tono?: TonoAlerta;
  titulo?: ReactNode;
  className?: string;
  children?: ReactNode;
}

// Mensaje en línea: el error se anuncia de inmediato (alert); el resto, con cortesía (status).
export function Alerta({ tono = 'info', titulo, className, children }: AlertaProps) {
  const Icono = ICONOS[tono];
  return (
    <Alert variant={tono} role={tono === 'error' ? 'alert' : 'status'} className={className}>
      <Icono aria-hidden="true" />
      {titulo && <AlertTitle>{titulo}</AlertTitle>}
      {children && <AlertDescription>{children}</AlertDescription>}
    </Alert>
  );
}
