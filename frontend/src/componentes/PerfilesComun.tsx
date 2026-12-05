export type Rol = 'GERENTE' | 'VENDEDOR' | 'MECANICO';

export interface FilaPerfil {
  id: number;
  codigo: string;
  nombre: string;
  rol: Rol;
  descripcion: string | null;
  modulos: string[];
  version: number;
}

export interface Modulo {
  codigo: string;
  nombre: string;
  esFinanciero: boolean;
  soloGerente: boolean;
}

export const ROLES: Record<Rol, string> = { GERENTE: 'Gerente', VENDEDOR: 'Vendedor', MECANICO: 'Mecánico' };

export const alternarModulo = (elegidos: string[], codigo: string) =>
  elegidos.includes(codigo) ? elegidos.filter((c) => c !== codigo) : [...elegidos, codigo];
