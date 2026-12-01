-- ILA-0065 SEL-36: tipo de vehículo; las motos existentes quedan como 'MOTO' por el DEFAULT.
ALTER TABLE tab_moto
    ADD COLUMN IF NOT EXISTS tipo_vehiculo VARCHAR(15) NOT NULL DEFAULT 'MOTO'
    CONSTRAINT ck_moto_tipo_vehiculo CHECK (tipo_vehiculo IN ('MOTO', 'MOTOCARGUERO'));
