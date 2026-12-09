import { AlertTriangleIcon } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { Alerta } from '@/componentes/Alerta';
import { Dialogo } from '@/componentes/Dialogo';
import { Button } from '@/componentes/ui/button';
import { Spinner } from '@/componentes/ui/spinner';

interface DialogoConfirmacionProps {
  titulo: ReactNode;
  descripcion?: ReactNode;
  etiquetaConfirmar?: string;
  etiquetaProcesando?: string;
  procesando?: boolean;
  error?: string | null;
  // Las acciones no destructivas (aprobar, enviar) usan el botón primario.
  destructiva?: boolean;
  alConfirmar: () => void;
  alCerrar: () => void;
  // Contenido extra, como el motivo de una anulación.
  children?: ReactNode;
}

// Confirmación única (S22): alertdialog con el foco en Cancelar para que Enter no borre por accidente.
export function DialogoConfirmacion({
  titulo,
  descripcion,
  etiquetaConfirmar = 'Eliminar',
  etiquetaProcesando = 'Eliminando…',
  procesando = false,
  error,
  destructiva = true,
  alConfirmar,
  alCerrar,
  children,
}: DialogoConfirmacionProps) {
  const cancelar = useRef<HTMLButtonElement>(null);
  const hayCuerpo = Boolean(children || error);

  return (
    <Dialogo
      rol="alertdialog"
      icono={destructiva ? AlertTriangleIcon : undefined}
      titulo={titulo}
      descripcion={descripcion}
      enfoqueInicial={cancelar}
      alCerrar={() => !procesando && alCerrar()}
      pie={
        <>
          <Button ref={cancelar} variant="secondary" disabled={procesando} onClick={alCerrar}>
            Cancelar
          </Button>
          <Button variant={destructiva ? 'destructive' : 'default'} disabled={procesando} onClick={alConfirmar}>
            {procesando && <Spinner data-icon="inline-start" aria-hidden="true" />}
            {procesando ? etiquetaProcesando : etiquetaConfirmar}
          </Button>
        </>
      }
    >
      {hayCuerpo ? (
        <>
          {children}
          {error && <Alerta tono="error">{error}</Alerta>}
        </>
      ) : undefined}
    </Dialogo>
  );
}
