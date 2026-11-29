-- =====================================================================
-- SIGER - Datos de demostración de MOD-03 (solo desarrollo)
-- Categorías de los cuatro tipos y algunos repuestos/accesorios con su
-- entrada inicial en el kardex, para probar CU-INV-01 a CU-INV-06.
--
-- Si la BD ya existía, aplicar con:
--   Get-Content db/init/010_datos_demo_inventario.sql | docker exec -i siger-db psql -U siger -d db_siger
-- =====================================================================

BEGIN;

INSERT INTO tab_categoria (nombre, tipo, subcategoria, descripcion) VALUES
    ('Frenos',               'REPUESTOS',        'REPUESTO',  'Pastillas, zapatas, discos y cables de freno'),
    ('Motor y transmisión',  'REPUESTOS',        'REPUESTO',  'Kits de arrastre, filtros, bujías y empaques'),
    ('Lubricantes',          'REPUESTOS',        'REPUESTO',  'Aceites de motor y de transmisión'),
    ('Cascos y protección',  'ACCESORIOS',       'ACCESORIO', 'Cascos, guantes y rodilleras'),
    ('Motos nuevas',         'MOTOS',            NULL,        'Motocicletas para la venta'),
    ('Mantenimiento',        'SERVICIOS_TALLER', NULL,        'Servicios de mantenimiento preventivo')
ON CONFLICT DO NOTHING;

-- Productos (stock inicial = entrada registrada en el kardex)
WITH datos(nombre, categoria, codigo_barras, stock, umbral) AS (
    VALUES
        ('Pastillas de freno delanteras Honda CB190R', 'Frenos',              '7750001000011', 12, 4),
        ('Kit de arrastre Yamaha FZ25 (cadena, piñón y catalina)', 'Motor y transmisión', '7750001000028', 3, 3),
        ('Bujía NGK CR8E',                              'Motor y transmisión', '7750001000035', 40, 10),
        ('Aceite Motul 5100 15W-50 1 L',                'Lubricantes',         '7750001000042', 6, 5),
        ('Casco integral LS2 talla M',                  'Cascos y protección', '7750001000059', 5, NULL)
),
insertados AS (
    INSERT INTO tab_producto (nombre, categoria_id, codigo_barras, stock_actual)
    SELECT d.nombre, c.id, d.codigo_barras, d.stock
      FROM datos d JOIN tab_categoria c ON c.nombre = d.categoria
    ON CONFLICT DO NOTHING
    RETURNING id, codigo_barras, stock_actual
),
umbrales AS (
    INSERT INTO tab_umbral_stock (producto_id, umbral)
    SELECT i.id, d.umbral FROM insertados i JOIN datos d ON d.codigo_barras = i.codigo_barras
     WHERE d.umbral IS NOT NULL
)
INSERT INTO tab_movimiento_producto (producto_id, tipo, cantidad, stock_resultante, observacion, usuario_id)
SELECT i.id, 'ENTRADA', i.stock_actual, i.stock_actual, 'Inventario inicial (datos de demostración)',
       (SELECT id FROM tab_usuario WHERE usuario = 'gerente')
  FROM insertados i;

COMMIT;
