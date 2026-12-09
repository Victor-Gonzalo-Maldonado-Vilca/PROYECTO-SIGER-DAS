// Formato único de montos (S27): "S/ 5,490.00", con separador de miles y dos decimales.
const formatoSoles = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const soles = (monto: number): string => `S/ ${formatoSoles.format(monto)}`;
