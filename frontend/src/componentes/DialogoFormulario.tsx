import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Alerta } from '@/componentes/Alerta';
import { Dialogo } from '@/componentes/Dialogo';
import { Button } from '@/componentes/ui/button';
import { Spinner } from '@/componentes/ui/spinner';

interface DialogoFormularioProps {
  titulo: ReactNode;
  descripcion?: ReactNode;
  icono?: LucideIcon;
  alCerrar: () => void;
  alEnviar: () => void;
  etiquetaEnviar?: string;
  etiquetaEnviando?: string;
  enviando?: boolean;
  // Error general sin campo; el de un campo se muestra junto a ese campo (Campo).
  error?: string | null;
  ancho?: 'normal' | 'amplio' | 'extra';
  // Acciones extra a la izquierda del pie, como "Eliminar" en una edición.
  accionesExtra?: ReactNode;
  children: ReactNode;
}

// Alta y edición (S17, S18): Radix enfoca el primer campo al abrir; Cancelar y Guardar se bloquean al enviar.
export function DialogoFormulario({
  titulo,
  descripcion,
  icono,
  alCerrar,
  alEnviar,
  etiquetaEnviar = 'Guardar',
  etiquetaEnviando = 'Guardando…',
  enviando = false,
  error,
  ancho = 'normal',
  accionesExtra,
  children,
}: DialogoFormularioProps) {
  return (
    <Dialogo
      titulo={titulo}
      descripcion={descripcion}
      icono={icono}
      ancho={ancho}
      alCerrar={() => !enviando && alCerrar()}
      alEnviar={() => !enviando && alEnviar()}
      pie={
        <>
          {accionesExtra && <div className="flex gap-2 sm:mr-auto">{accionesExtra}</div>}
          <Button variant="secondary" disabled={enviando} onClick={alCerrar}>
            Cancelar
          </Button>
          <Button type="submit" disabled={enviando}>
            {enviando && <Spinner data-icon="inline-start" aria-hidden="true" />}
            {enviando ? etiquetaEnviando : etiquetaEnviar}
          </Button>
        </>
      }
    >
      {children}
      {error && <Alerta tono="error">{error}</Alerta>}
    </Dialogo>
  );
}
