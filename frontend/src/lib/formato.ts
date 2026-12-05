// Importes con separador de miles y dos decimales, igual en todo el sistema (S/ 12,500.00).
export const importe = (n: number) => n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
