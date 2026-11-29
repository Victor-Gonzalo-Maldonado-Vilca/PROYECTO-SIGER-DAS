import type { DataSource } from 'typeorm';

/**
 * Apoyo de las pruebas de integración: devuelve los correlativos anuales de órdenes
 * (ORD-AAAA-XXXX) y proformas (PRO-AAAA-XXXX) al último N.° realmente usado, para que
 * los registros de prueba borrados no dejen huecos en la numeración de la BD de desarrollo.
 */
export async function reiniciarCorrelativos(ds: DataSource): Promise<void> {
  await ds.query(
    `UPDATE tab_correlativo_anual SET ultimo_numero = COALESCE(
       (SELECT MAX(SPLIT_PART(nro_orden, '-', 3)::INT) FROM tab_os WHERE nro_orden LIKE 'ORD-' || anio || '-%'), 0)
      WHERE entidad = 'ORDEN_SERVICIO'`,
  );
  await ds.query(
    `UPDATE tab_correlativo_anual SET ultimo_numero = COALESCE(
       (SELECT MAX(SPLIT_PART(nro_proforma, '-', 3)::INT) FROM tab_p WHERE nro_proforma LIKE 'PRO-' || anio || '-%'), 0)
      WHERE entidad = 'PROFORMA'`,
  );
}
