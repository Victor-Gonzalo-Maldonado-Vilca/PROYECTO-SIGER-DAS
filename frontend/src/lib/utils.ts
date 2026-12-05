import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Tokens propios de index.css: sin esto tailwind-merge confunde `text-aux` con un color.
const fusionar = extendTailwindMerge({ extend: { theme: { text: ['aux'], spacing: ['page', 'section', 'field'] } } });

export function cn(...clases: ClassValue[]) {
  return fusionar(clsx(clases));
}
