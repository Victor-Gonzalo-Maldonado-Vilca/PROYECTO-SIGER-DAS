import { MoreHorizontalIcon, type LucideIcon } from 'lucide-react';
import { Fragment } from 'react';
import { Button } from '@/componentes/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/componentes/ui/dropdown-menu';

export interface Accion {
  etiqueta: string;
  alSeleccionar: () => void;
  // Obligatorio (S16): toda opción del menú "⋯" lleva su ícono.
  icono: LucideIcon;
  destructiva?: boolean;
  deshabilitada?: boolean;
}

interface MenuAccionesProps {
  // Nombre accesible del botón: debe decir sobre qué registro actúa ("Acciones de Bujía NGK").
  etiqueta: string;
  acciones: Accion[];
}

// Menú "…" de una fila; las acciones destructivas van al final, separadas.
export function MenuAcciones({ etiqueta, acciones }: MenuAccionesProps) {
  const normales = acciones.filter((accion) => !accion.destructiva);
  const destructivas = acciones.filter((accion) => accion.destructiva);

  const item = (accion: Accion) => {
    const Icono = accion.icono;
    return (
      <DropdownMenuItem
        key={accion.etiqueta}
        variant={accion.destructiva ? 'destructive' : 'default'}
        disabled={accion.deshabilitada}
        onSelect={accion.alSeleccionar}
      >
        <Icono aria-hidden="true" />
        {accion.etiqueta}
      </DropdownMenuItem>
    );
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={etiqueta} className="text-muted-foreground data-[state=open]:bg-accent">
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {normales.length > 0 && <DropdownMenuGroup>{normales.map(item)}</DropdownMenuGroup>}
        {destructivas.length > 0 && (
          <Fragment>
            {normales.length > 0 && <DropdownMenuSeparator />}
            <DropdownMenuGroup>{destructivas.map(item)}</DropdownMenuGroup>
          </Fragment>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
