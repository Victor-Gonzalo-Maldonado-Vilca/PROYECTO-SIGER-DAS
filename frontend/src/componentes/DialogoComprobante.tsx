import { ReceiptIcon } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { Alerta } from '@/componentes/Alerta';
import { Dialogo } from '@/componentes/Dialogo';
import { DocumentoComprobante, nombreComprobante, type DocumentoComprobanteDatos } from '@/componentes/DocumentoComprobante';
import { Button } from '@/componentes/ui/button';
import { Spinner } from '@/componentes/ui/spinner';

interface DialogoComprobanteProps {
  documento: DocumentoComprobanteDatos;
  descripcion?: ReactNode;
  vistaPrevia?: { nota: string; etiquetaNumero?: string | null };
  etiquetaConfirmar: string;
  etiquetaProcesando: string;
  procesando?: boolean;
  error?: string | null;
  alConfirmar: () => void;
  alCerrar: () => void;
}

// Vista previa y confirmación de un comprobante (S27): el documento real en un modal amplio, foco en Cancelar.
export function DialogoComprobante({
  documento,
  descripcion,
  vistaPrevia,
  etiquetaConfirmar,
  etiquetaProcesando,
  procesando = false,
  error,
  alConfirmar,
  alCerrar,
}: DialogoComprobanteProps) {
  const cancelar = useRef<HTMLButtonElement>(null);

  return (
    <Dialogo
      rol="alertdialog"
      ancho="amplio"
      icono={ReceiptIcon}
      titulo={vistaPrevia ? `Vista previa · ${nombreComprobante(documento.tipo)}` : nombreComprobante(documento.tipo)}
      descripcion={descripcion}
      enfoqueInicial={cancelar}
      alCerrar={() => !procesando && alCerrar()}
      pie={
        <>
          <Button ref={cancelar} variant="secondary" disabled={procesando} onClick={alCerrar}>
            Cancelar
          </Button>
          <Button disabled={procesando} onClick={alConfirmar}>
            {procesando && <Spinner data-icon="inline-start" aria-hidden="true" />}
            {procesando ? etiquetaProcesando : etiquetaConfirmar}
          </Button>
        </>
      }
    >
      {error && <Alerta tono="error">{error}</Alerta>}
      <DocumentoComprobante documento={documento} vistaPrevia={vistaPrevia} />
    </Dialogo>
  );
}
