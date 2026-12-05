import { StatusBadge } from '@/componentes/StatusBadge';
import type { EstadoCliente } from '../tipos';

const ETIQUETA_ESTADO: Record<EstadoCliente, string> = { ACTIVO: 'Activo', INACTIVO: 'Inactivo' };

export const EstadoClienteBadge = ({ estado }: { estado: EstadoCliente }) => (
  <StatusBadge estado={estado}>{ETIQUETA_ESTADO[estado]}</StatusBadge>
);

export const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-PE');
