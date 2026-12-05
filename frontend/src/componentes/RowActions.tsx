import { Ellipsis, type LucideIcon } from 'lucide-react';
import { Button } from '@/componentes/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/componentes/ui/dropdown-menu';

export interface AccionFila {
  etiqueta: string;
  Icono: LucideIcon;
  alSeleccionar: () => void;
  destructiva?: boolean;
  deshabilitada?: boolean;
}

// D12: acciones secundarias de una fila en un menú «⋯»; lo destructivo, al final y separado.
export function RowActions({ etiqueta, acciones }: { etiqueta: string; acciones: AccionFila[] }) {
  if (acciones.length === 0) return null;
  const normales = acciones.filter((a) => !a.destructiva);
  const destructivas = acciones.filter((a) => a.destructiva);
  const item = (a: AccionFila) => (
    <DropdownMenuItem
      key={a.etiqueta}
      variant={a.destructiva ? 'destructive' : 'default'}
      disabled={a.deshabilitada}
      onSelect={a.alSeleccionar}
    >
      <a.Icono aria-hidden="true" />
      {a.etiqueta}
    </DropdownMenuItem>
  );
  return (
    // El menú vive dentro de una fila clicable: sus clics no deben abrir el detalle.
    <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={`Acciones de ${etiqueta}`} className="text-muted-foreground data-[state=open]:bg-secondary data-[state=open]:text-foreground">
            <Ellipsis aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          {normales.length > 0 && <DropdownMenuGroup>{normales.map(item)}</DropdownMenuGroup>}
          {normales.length > 0 && destructivas.length > 0 && <DropdownMenuSeparator />}
          {destructivas.length > 0 && <DropdownMenuGroup>{destructivas.map(item)}</DropdownMenuGroup>}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
