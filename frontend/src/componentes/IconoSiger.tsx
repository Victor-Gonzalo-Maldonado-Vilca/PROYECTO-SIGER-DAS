import { cn } from '@/lib/utils';

// Monograma "S" como ruta con punto de destino (DESIGN.md §9); colores por token para seguir al tema.
export function IconoSiger({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('size-6 shrink-0', className)}>
      <rect width="32" height="32" rx="8" className="fill-foreground" />
      <path
        d="M22.5 8.5H13.5a3.75 3.75 0 0 0 0 7.5h5a3.75 3.75 0 0 1 0 7.5h-4.5"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-background"
      />
      <circle cx="9.25" cy="23.5" r="2.25" className="fill-link" />
    </svg>
  );
}
