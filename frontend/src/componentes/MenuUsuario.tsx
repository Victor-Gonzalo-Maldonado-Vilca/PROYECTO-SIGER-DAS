import { ChevronDown, CircleUser, LogOut } from 'lucide-react';
import { Button } from '@/componentes/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/componentes/ui/dropdown-menu';
import type { Usuario } from '@/tipos';

export function MenuUsuario({ usuario, alSalir }: { usuario: Usuario; alSalir: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="sm">
          <CircleUser aria-hidden="true" />
          <span className="sr-only max-w-48 truncate lg:not-sr-only">{usuario.nombreCompleto}</span>
          <ChevronDown aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuLabel className="flex flex-col">
          <span>{usuario.nombreCompleto}</span>
          <span className="text-xs font-normal text-muted-foreground">{usuario.rol}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onSelect={alSalir}>
            <LogOut aria-hidden="true" />
            Salir
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
