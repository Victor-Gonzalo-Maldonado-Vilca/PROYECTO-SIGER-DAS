import type { ReactNode } from 'react';
import { Mensaje } from '@/componentes/Mensaje';
import { DetailSheet } from '@/componentes/SidePanel';
import type { ErrorApi } from '../api/cliente';

// Piezas de presentación compartidas por las pantallas de taller (MOD-06).
export const Sutil = ({ children }: { children: ReactNode }) => (
  <span className="font-normal text-muted-foreground">{children}</span>
);

export const TituloBloque = ({ children }: { children: ReactNode }) => (
  <h3 data-slot="titulo-bloque" className="text-base font-semibold">{children}</h3>
);

export function MensajeError({ error, children }: { error: ErrorApi; children?: ReactNode }) {
  return (
    <Mensaje tono="error">
      {error.codigo && <strong>{error.codigo}: </strong>}
      {error.mensaje}
      {children}
    </Mensaje>
  );
}

// Panel lateral mientras se carga el registro o cuando la carga falla.
export function PanelEspera({ error, texto, titulo, alVolver }: { error: ErrorApi | null; texto: string; titulo: string; alVolver: () => void }) {
  return (
    <DetailSheet abierto titulo={titulo} alCerrar={alVolver}>
      {error ? (
        <Mensaje tono="error">{error.mensaje}</Mensaje>
      ) : (
        <p data-slot="texto" role="status" className="text-sm text-muted-foreground">{texto}</p>
      )}
    </DetailSheet>
  );
}
