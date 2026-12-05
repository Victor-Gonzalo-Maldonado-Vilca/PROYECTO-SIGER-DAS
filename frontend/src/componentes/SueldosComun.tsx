import { importe } from '@/lib/formato';
export interface OpcionEmpleado {
  id: number;
  codigo: string;
  nombreCompleto: string;
  tieneSueldoVigente: boolean;
}

export const soles = (n: number) => `S/ ${importe(n)}`;
// AAAA-MM-DD -> DD/MM/AAAA sin pasar por Date (evita el desfase de zona horaria).
export const fecha = (iso: string) => iso.split('-').reverse().join('/');
