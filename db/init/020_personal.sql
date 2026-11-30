-- =====================================================================
-- SIGER - MOD-07 Personal / RR.HH. (EDU-0007, EDU-0011; ILA-0027)
-- Vista Lógica Fig08: Empleado "tiene cuenta" 0..1 y "percibe" SueldoEmpleado
-- con un único sueldo vigente por empleado.
-- Si la BD ya existía, aplicar con:
--   Get-Content db/init/020_personal.sql | docker exec -i siger-db psql -U siger -d db_siger
-- =====================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS tab_empleado (
    id               SERIAL       PRIMARY KEY,
    -- TBL-25 Código: derivado del id para no necesitar otro correlativo.
    codigo           VARCHAR(12)  GENERATED ALWAYS AS ('EMP-' || LPAD(id::TEXT, 4, '0')) STORED,
    nombre_completo  VARCHAR(120) NOT NULL,
    dni              VARCHAR(8)   NOT NULL CHECK (dni ~ '^[0-9]{8}$'),
    direccion        VARCHAR(200) NOT NULL,
    telefono         VARCHAR(15)  NOT NULL,
    cargo            VARCHAR(60)  NOT NULL,
    -- SEL-16 (RN-PER-02): determina el perfil de permisos (EDU-0008).
    rol              VARCHAR(10)  NOT NULL CHECK (rol IN ('GERENTE', 'VENDEDOR', 'MECANICO')),
    -- Cuenta de acceso 0..1; se vincula en ILA-0067 (MOD-01).
    usuario_id       INT          REFERENCES tab_usuario(id),
    fecha_registro   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    -- Bloqueo optimista para ILA-0029.
    version          INT          NOT NULL DEFAULT 1,
    CONSTRAINT uq_empleado_dni UNIQUE (dni),
    CONSTRAINT uq_empleado_usuario UNIQUE (usuario_id)
);

CREATE INDEX IF NOT EXISTS ix_empleado_nombre ON tab_empleado (LOWER(nombre_completo));

-- EDU-0011: historial de sueldos base; solo uno vigente por empleado (RN-PER-08, MSG-124).
CREATE TABLE IF NOT EXISTS tab_sueldo_empleado (
    id               SERIAL        PRIMARY KEY,
    empleado_id      INT           NOT NULL REFERENCES tab_empleado(id),
    monto            NUMERIC(10,2) NOT NULL CHECK (monto > 0),
    fecha_vigencia   DATE          NOT NULL,
    vigente          BOOLEAN       NOT NULL DEFAULT TRUE,
    fecha_registro   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_sueldo_vigente_por_empleado
    ON tab_sueldo_empleado (empleado_id) WHERE vigente;

COMMIT;
