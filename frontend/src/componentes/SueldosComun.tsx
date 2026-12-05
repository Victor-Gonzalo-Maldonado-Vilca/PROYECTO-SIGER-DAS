export interface OpcionEmpleado {
  id: number;
  codigo: string;
  nombreCompleto: string;
  tieneSueldoVigente: boolean;
}

export const soles = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
// AAAA-MM-DD -> DD/MM/AAAA sin pasar por Date (evita el desfase de zona horaria).
export const fecha = (iso: string) => iso.split('-').reverse().join('/');
