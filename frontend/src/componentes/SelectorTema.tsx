import { MonitorIcon, MoonIcon, SunIcon, type LucideIcon } from 'lucide-react';
import { ToggleGroup as ToggleGroupPrimitive } from 'radix-ui';
import { useTema, type Tema } from '@/estado/tema';
import { cn } from '@/lib/utils';

const OPCIONES: ReadonlyArray<{ valor: Tema; etiqueta: string; icono: LucideIcon }> = [
  { valor: 'claro', etiqueta: 'Claro', icono: SunIcon },
  { valor: 'oscuro', etiqueta: 'Oscuro', icono: MoonIcon },
  { valor: 'sistema', etiqueta: 'Sistema', icono: MonitorIcon },
];

// Segmentado de 3 opciones (claro, oscuro, sistema); el tema se guarda en siger-tema (DESIGN.md §2).
export function SelectorTema({ className, conTexto = false }: { className?: string; conTexto?: boolean }) {
  const tema = useTema((s) => s.tema);
  const cambiarTema = useTema((s) => s.cambiarTema);
  return (
    <ToggleGroupPrimitive.Root
      type="single"
      aria-label="Tema"
      value={tema}
      onValueChange={(v) => v && cambiarTema(v as Tema)}
      className={cn('inline-flex items-center gap-0.5 rounded-md bg-muted p-0.5', className)}
    >
      {OPCIONES.map(({ valor, etiqueta, icono: Icono }) => (
        <ToggleGroupPrimitive.Item
          key={valor}
          value={valor}
          role="radio"
          aria-checked={tema === valor}
          aria-label={etiqueta}
          title={etiqueta}
          className={cn(
            'inline-flex h-6 cursor-pointer items-center justify-center gap-1.5 rounded-sm px-1.5 text-xs font-medium text-muted-foreground transition-colors duration-[120ms] outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm',
            conTexto && 'flex-1 px-2',
          )}
        >
          <Icono aria-hidden="true" className="size-3.5" />
          {conTexto && <span>{etiqueta}</span>}
        </ToggleGroupPrimitive.Item>
      ))}
    </ToggleGroupPrimitive.Root>
  );
}
