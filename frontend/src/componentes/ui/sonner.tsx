import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { useTema } from '@/estado/tema';

// Toasts abajo a la derecha, 4s (DESIGN.md §8); el tema sigue al selector, no solo al sistema operativo.
function Toaster(props: ToasterProps) {
  const tema = useTema((s) => s.tema);
  return (
    <Sonner
      theme={tema === 'claro' ? 'light' : tema === 'oscuro' ? 'dark' : 'system'}
      position="bottom-right"
      duration={4000}
      className="toaster group"
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': '12px',
        } as React.CSSProperties
      }
      toastOptions={{ style: { fontFamily: 'inherit', fontSize: '14px', boxShadow: 'var(--sombra-md)' } }}
      {...props}
    />
  );
}

export { Toaster };
