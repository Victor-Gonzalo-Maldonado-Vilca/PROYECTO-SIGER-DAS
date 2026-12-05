import type { ReactNode } from 'react';

// Código de control del catálogo junto a su etiqueta.
export const Sutil = ({ children }: { children: ReactNode }) => <span className="font-normal text-muted-foreground">{children}</span>;

export const Cargando = () => (
  <p data-slot="texto" className="text-sm text-muted-foreground">
    Cargando…
  </p>
);
