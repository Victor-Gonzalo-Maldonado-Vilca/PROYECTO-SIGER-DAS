-- =====================================================================
-- SIGER - MOD-06 Proveedores (EDU-0006; ILA-0023 a ILA-0026)
--
-- Si la BD ya existía, aplicar con:
--   docker exec -i siger-db psql -U siger -d db_siger < db/init/060_proveedores.sql
-- =====================================================================

BEGIN;

-- SEL-15: catálogo de rubros
CREATE TABLE IF NOT EXISTS tab_rubro (
  id     SERIAL      PRIMARY KEY,
  nombre VARCHAR(60) NOT NULL,
  CONSTRAINT uq_rubro_nombre UNIQUE (nombre)
);

INSERT INTO tab_rubro (nombre)
VALUES ('Repuestos'), ('Lubricantes'), ('Llantas'), ('Motos'), ('Accesorios'), ('Servicios')
ON CONFLICT (nombre) DO NOTHING;

CREATE TABLE IF NOT EXISTS tab_proveedor (
  id             SERIAL        PRIMARY KEY,
  -- Código PRV-XXXX (crece sin truncar a partir de 9999)
  codigo         VARCHAR(16)   GENERATED ALWAYS AS
                   ('PRV-' || LPAD(id::text, GREATEST(4, LENGTH(id::text)), '0')) STORED,
  nombre         VARCHAR(150)  NOT NULL,
  ruc            VARCHAR(11)   NOT NULL,
  direccion      VARCHAR(200)  NOT NULL,
  rubro_id       INT           NOT NULL,
  contacto       VARCHAR(100)  NOT NULL,
  telefono       VARCHAR(20),
  correo         VARCHAR(100),
  -- ILA-0025: precios opcionales, solo se registran al actualizar
  precio_costo   NUMERIC(12,2),
  precio_venta   NUMERIC(12,2),
  fecha_registro TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  version        INT           NOT NULL DEFAULT 1,
  CONSTRAINT uq_proveedor_ruc UNIQUE (ruc),
  CONSTRAINT ck_proveedor_ruc CHECK (ruc ~ '^[0-9]{11}$'),
  CONSTRAINT fk_proveedor_rubro FOREIGN KEY (rubro_id) REFERENCES tab_rubro (id),
  CONSTRAINT ck_proveedor_precio_costo CHECK (precio_costo IS NULL OR precio_costo > 0),
  CONSTRAINT ck_proveedor_margen CHECK (precio_venta IS NULL OR (precio_costo IS NOT NULL AND precio_venta > precio_costo))
);

COMMIT;
