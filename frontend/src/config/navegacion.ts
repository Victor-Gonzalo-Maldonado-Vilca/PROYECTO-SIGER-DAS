import type { LucideIcon } from 'lucide-react';

// S11: orden de las áreas del menú; cada pantalla de PANTALLAS declara la suya.
export const AREAS = [
  'Ventas',
  'Taller',
  'Inventario',
  'Clientes y proveedores',
  'Facturación',
  'Finanzas',
  'Personal',
  'Seguridad',
] as const;

export type Area = (typeof AREAS)[number];

export interface ItemNavegacion {
  clave: string;
  titulo: string;
  area: Area;
  Icono: LucideIcon;
}

// Solo las áreas con alguna pantalla permitida, en el orden de AREAS.
export const agruparPorArea = <T extends ItemNavegacion>(pantallas: ReadonlyArray<T>) =>
  AREAS.map((area) => ({ area, pantallas: pantallas.filter((p) => p.area === area) })).filter(
    (grupo) => grupo.pantallas.length > 0,
  );
