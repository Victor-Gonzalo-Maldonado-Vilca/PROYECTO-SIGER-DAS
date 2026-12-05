import { useRef, type ReactNode } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/componentes/ui/alert-dialog';

interface Props {
  abierto: boolean;
  titulo: string;
  descripcion: ReactNode;
  textoConfirmar: string;
  textoOcupado: string;
  ocupado?: boolean;
  destructivo?: boolean;
  alConfirmar: () => void;
  alCancelar: () => void;
  children?: ReactNode;
}

export function ConfirmDialog({
  abierto, titulo, descripcion, textoConfirmar, textoOcupado, ocupado = false, destructivo = false, alConfirmar, alCancelar, children,
}: Props) {
  // Se abre sin Trigger de Radix: hay que recordar quién tenía el foco.
  const abridor = useRef<HTMLElement | null>(null);
  return (
    <AlertDialog open={abierto} onOpenChange={(abrir) => { if (!abrir && !ocupado) alCancelar(); }}>
      <AlertDialogContent
        onOpenAutoFocus={() => { abridor.current = document.activeElement as HTMLElement | null; }}
        onCloseAutoFocus={(e) => { e.preventDefault(); abridor.current?.focus(); }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>{descripcion}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={ocupado}>Cancelar</AlertDialogCancel>
          {/* Se cierra cuando el llamador confirma que se guardó, no al pulsar. */}
          <AlertDialogAction
            variant={destructivo ? 'destructive' : 'default'}
            disabled={ocupado}
            onClick={(e) => { e.preventDefault(); alConfirmar(); }}
          >
            {ocupado ? textoOcupado : textoConfirmar}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
