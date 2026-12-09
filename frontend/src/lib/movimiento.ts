// Popover, menú, tooltip y select: fade + scale desde 0.97 en 150ms con origen en el disparador (DESIGN.md §6).
export const animacionFlotante =
  'duration-150 ease-salida data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-97 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-97';

// Superficie común de los elementos flotantes: --popover, radio 12px y sombra media.
export const superficieFlotante =
  'z-50 overflow-hidden overscroll-contain rounded-lg border border-transparent bg-popover text-popover-foreground shadow-md';
