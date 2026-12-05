import { StatusBadge } from '@/componentes/StatusBadge';

export type Rol = 'GERENTE' | 'VENDEDOR' | 'MECANICO';

export interface FilaCuenta {
  id: number;
  usuario: string;
  nombreCompleto: string;
  perfil: string;
  estado: 'ACTIVA' | 'INACTIVA';
  codigoEmpleado: string | null;
  ultimoIngreso: string | null;
  perfilId: number;
  rolEmpleado: Rol | null;
  version: number;
  fechaDesactivacion: string | null;
}

export interface Opciones {
  empleados: Array<{ id: number; codigo: string; nombreCompleto: string; rol: Rol }>;
  perfiles: Array<{ id: number; nombre: string; rol: Rol }>;
}

export const ROLES: Record<Rol, string> = { GERENTE: 'Gerente', VENDEDOR: 'Vendedor', MECANICO: 'Mecánico' };
export const ESTADOS: Record<FilaCuenta['estado'], string> = { ACTIVA: 'Activo', INACTIVA: 'Inactivo' };

// Fecha y hora del último acceso en hora de Perú, sin depender de la zona del navegador.
export const fechaHora = (iso: string) =>
  new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));

export function EstadoCuenta({ estado }: { estado: FilaCuenta['estado'] }) {
  return <StatusBadge estado={estado}>{ESTADOS[estado]}</StatusBadge>;
}
