-- Datos demo para probar sueldos (ILA-0043, ILA-0060) y mecánicos (ILA-0056); se puede reejecutar.
BEGIN;

INSERT INTO tab_empleado (nombre_completo, dni, direccion, telefono, cargo, rol) VALUES
  ('Mecánico Demo Uno', '90000001', 'Av. Demo 101', '900000001', 'Mecánico', 'MECANICO'),
  ('Mecánico Demo Dos', '90000002', 'Av. Demo 102', '900000002', 'Mecánico', 'MECANICO')
ON CONFLICT (dni) DO NOTHING;

-- El nombre evita tocar a un empleado real que tuviera el mismo DNI.
INSERT INTO tab_sueldo_empleado (empleado_id, monto, fecha_vigencia)
SELECT e.id, d.monto, DATE '2026-11-01'
  FROM (VALUES ('90000001', 'Mecánico Demo Uno', 1500.00), ('90000002', 'Mecánico Demo Dos', 1300.00)) d(dni, nombre, monto)
  JOIN tab_empleado e ON e.dni = d.dni AND e.nombre_completo = d.nombre
 WHERE NOT EXISTS (SELECT 1 FROM tab_sueldo_empleado s WHERE s.empleado_id = e.id AND s.vigente);

INSERT INTO tab_pago_sueldo (empleado_id, sueldo_empleado_id, monto, fecha_pago, usuario_id)
SELECT e.id, s.id, s.monto, DATE '2026-11-30', u.id
  FROM tab_empleado e
  JOIN tab_sueldo_empleado s ON s.empleado_id = e.id AND s.vigente
  JOIN tab_usuario u ON u.usuario = 'gerente'
 WHERE (e.dni, e.nombre_completo) IN (('90000001', 'Mecánico Demo Uno'), ('90000002', 'Mecánico Demo Dos'))
   AND NOT EXISTS (SELECT 1 FROM tab_pago_sueldo p WHERE p.empleado_id = e.id AND p.fecha_pago = DATE '2026-11-30');

COMMIT;
