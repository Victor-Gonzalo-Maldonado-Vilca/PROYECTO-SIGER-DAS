-- =====================================================================
-- SIGER - MOD-03 Inventario y Repuestos
--   EDU-0009 Categorías (CU-INV-01 a CU-INV-03)
--   EDU-0013 Productos  (CU-INV-04 a CU-INV-06: entrada, salida y kardex)
--   EDU-0012 Umbral de stock mínimo (fuente única del stock mínimo; Vista Lógica §7.4.3)
--
-- Vista Lógica, Tabla de correspondencia clase -> tabla:
--   Categoria            -> Tab_categoria
--   Producto (Repuesto / Accesorio) -> Tab_producto (herencia en tabla única)
--   MovimientoProducto   -> Tab_movimiento_producto (tabla dependiente)
--   UmbralStock          -> Tab_umbral_stock
--
-- Si la BD ya existía, aplicar con:
--   Get-Content db/init/009_inventario.sql | docker exec -i siger-db psql -U siger -d db_siger
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- Categoria (CU-INV-01). RN-INV-01: las categorías de tipo REPUESTOS o
-- ACCESORIOS tienen subcategoría obligatoria (Repuesto / Accesorio); las de
-- MOTOS o SERVICIOS_TALLER no la tienen (RN-INV-03). RN-INV-02: sin homónimos.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tab_categoria (
    id            SERIAL       PRIMARY KEY,
    nombre        VARCHAR(80)  NOT NULL,
    tipo          VARCHAR(16)  NOT NULL CHECK (tipo IN ('MOTOS', 'REPUESTOS', 'ACCESORIOS', 'SERVICIOS_TALLER')),
    subcategoria  VARCHAR(9)   CHECK (subcategoria IN ('REPUESTO', 'ACCESORIO')),
    descripcion   VARCHAR(300),
    version       INT          NOT NULL DEFAULT 1,
    CONSTRAINT ck_categoria_subcategoria CHECK (
        (tipo IN ('REPUESTOS', 'ACCESORIOS')) = (subcategoria IS NOT NULL)
    )
);
-- Unicidad sin distinguir mayúsculas («Frenos» = «FRENOS»).
CREATE UNIQUE INDEX IF NOT EXISTS uq_categoria_nombre ON tab_categoria (LOWER(nombre));

-- ---------------------------------------------------------------------
-- Producto (CU-INV-04). El tipo (Repuesto / Accesorio) lo da la subcategoría
-- de su categoría. stock_actual nunca es negativo (RN-INV-07).
-- RN-INV-06: código de barras/QR único.
-- ---------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS seq_producto;
CREATE TABLE IF NOT EXISTS tab_producto (
    id             SERIAL       PRIMARY KEY,
    codigo         VARCHAR(12)  NOT NULL UNIQUE DEFAULT ('PRD-' || LPAD(NEXTVAL('seq_producto')::TEXT, 5, '0')),
    nombre         VARCHAR(120) NOT NULL,
    descripcion    VARCHAR(300),
    categoria_id   INT          NOT NULL,
    codigo_barras  VARCHAR(40),
    stock_actual   INT          NOT NULL DEFAULT 0,
    fecha_registro TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_producto_categoria FOREIGN KEY (categoria_id) REFERENCES tab_categoria(id),
    CONSTRAINT ck_producto_stock_no_negativo CHECK (stock_actual >= 0)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_producto_codigo_barras ON tab_producto (codigo_barras)
    WHERE codigo_barras IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_producto_nombre ON tab_producto (LOWER(nombre));
CREATE INDEX IF NOT EXISTS ix_producto_categoria ON tab_producto (categoria_id);

-- ---------------------------------------------------------------------
-- UmbralStock: un único umbral activo por producto (RN-INV-09).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tab_umbral_stock (
    producto_id  INT          PRIMARY KEY REFERENCES tab_producto(id),
    umbral       INT          NOT NULL CHECK (umbral >= 0),
    activo       BOOLEAN      NOT NULL DEFAULT TRUE,
    actualizado  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- MovimientoProducto (kardex). RN-INV-05: todo ingreso o retiro físico
-- queda respaldado por un movimiento, en la misma transacción que el stock.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tab_movimiento_producto (
    id               BIGSERIAL    PRIMARY KEY,
    producto_id      INT          NOT NULL REFERENCES tab_producto(id),
    tipo             VARCHAR(7)   NOT NULL CHECK (tipo IN ('ENTRADA', 'SALIDA')),
    cantidad         INT          NOT NULL CHECK (cantidad > 0),
    stock_resultante INT          NOT NULL CHECK (stock_resultante >= 0),
    fecha            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    -- Salida: SEL-43 (MECANICO / CLIENTE) y SEL-44 (destinatario). Entrada: referencia INP-94.
    destino_tipo     VARCHAR(8)   CHECK (destino_tipo IN ('MECANICO', 'CLIENTE')),
    destino_id       INT,
    destino_nombre   VARCHAR(150),
    observacion      VARCHAR(200),
    usuario_id       INT          NOT NULL REFERENCES tab_usuario(id),
    CONSTRAINT ck_movimiento_destino CHECK (
        (tipo = 'SALIDA') = (destino_tipo IS NOT NULL AND destino_id IS NOT NULL)
    )
);
CREATE INDEX IF NOT EXISTS ix_movimiento_producto ON tab_movimiento_producto (producto_id, fecha DESC);

COMMIT;
