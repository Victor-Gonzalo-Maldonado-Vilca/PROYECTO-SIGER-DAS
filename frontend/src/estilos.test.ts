import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cn } from './lib/utils';

const raiz = join(process.cwd(), 'src');
const archivos = (readdirSync(raiz, { recursive: true }) as string[]).filter(
  (a) => /\.(tsx?|css)$/.test(a) && !/\.test\.tsx?$/.test(a),
);
const leer = (ruta: string) => readFileSync(join(raiz, ruta), 'utf8');

// estilos.css es heredado y se elimina al terminar la migración (T19).
const PERMITIDOS = ['index.css', 'estilos.css'];
const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch)\(/;
const PALETA_TAILWIND =
  /\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b/;

describe('sistema de diseño', () => {
  it('declara en index.css los tokens exigidos', () => {
    const css = leer('index.css');
    const tokens = [
      'background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground', 'primary',
      'primary-foreground', 'secondary', 'secondary-foreground', 'muted', 'muted-foreground', 'accent',
      'accent-foreground', 'destructive', 'border', 'input', 'ring', 'sidebar', 'sidebar-foreground',
      'sidebar-accent', 'sidebar-border', 'success', 'warning', 'information',
    ];
    for (const token of tokens) {
      expect(css, token).toContain(`--${token}:`);
      expect(css, token).toContain(`--color-${token}:`);
    }
  });

  it('no usa colores fuera de index.css', () => {
    const infractores = archivos
      .filter((a) => !PERMITIDOS.includes(relative(raiz, join(raiz, a))))
      .flatMap((a) =>
        leer(a)
          .split('\n')
          .map((linea, i) => ({ linea, donde: `${a}:${i + 1}` }))
          .filter(({ linea }) => COLOR_LITERAL.test(linea) || PALETA_TAILWIND.test(linea))
          .map(({ donde, linea }) => `${donde} ${linea.trim()}`),
      );
    expect(infractores).toEqual([]);
  });

  it('cn conserva a la vez los tokens propios de tamaño y el color de texto', () => {
    expect(cn('text-aux', 'text-muted-foreground')).toBe('text-aux text-muted-foreground');
    expect(cn('p-page', 'p-4')).toBe('p-4');
  });
});
