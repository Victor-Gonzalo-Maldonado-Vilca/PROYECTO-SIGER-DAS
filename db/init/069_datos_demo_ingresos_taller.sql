-- Datos demo de ingresos de taller (ILA-0056); requiere 067 y 068; se puede reejecutar.
BEGIN;

INSERT INTO tab_ingreso (area_id, monto, concepto, fecha, usuario_id, empleado_id)
SELECT a.id, d.monto, d.concepto, d.fecha, u.id, e.id
  FROM (VALUES
          ('90000001', 'Mecánico Demo Uno', 120.00, 'Demo taller: afinamiento', DATE '2026-11-10'),
          ('90000001', 'Mecánico Demo Uno',  80.00, 'Demo taller: cambio de frenos', DATE '2026-11-18'),
          ('90000002', 'Mecánico Demo Dos', 150.00, 'Demo taller: reparación de motor', DATE '2026-11-24')
       ) d(dni, nombre, monto, concepto, fecha)
  JOIN tab_empleado e ON e.dni = d.dni AND e.nombre_completo = d.nombre
  JOIN tab_area_negocio a ON a.nombre = 'Servicio de Taller'
  JOIN tab_usuario u ON u.usuario = 'gerente'
 WHERE NOT EXISTS (SELECT 1 FROM tab_ingreso i WHERE i.concepto = d.concepto AND i.fecha = d.fecha);

COMMIT;
