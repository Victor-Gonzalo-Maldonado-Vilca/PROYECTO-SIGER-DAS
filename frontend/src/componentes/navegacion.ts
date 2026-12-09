import type { LucideIcon } from 'lucide-react';

// Áreas del sidebar en el orden de DESIGN.md §8.
export const GRUPOS = ['Ventas', 'Taller', 'Inventario', 'Finanzas', 'Personal y seguridad'] as const;
export type Grupo = (typeof GRUPOS)[number];

export interface PantallaNav {
  clave: string;
  titulo: string;
  grupo: Grupo;
  icono: LucideIcon;
}
