# Ejecución y pruebas

## Requisitos

- Node.js 22.13 o superior
- pnpm 11.1.1 exacto; `corepack enable pnpm` toma esa versión sola. No uses `npm`: los paquetes lo rechazan.
- Docker Desktop, para correr PostgreSQL 15

## Puesta en marcha

```bash
# 1. Base de datos (la primera vez crea las tablas y los usuarios de prueba)
docker compose up -d

# 2. Backend
cd backend
cp .env.example .env        # en Windows PowerShell: copy .env.example .env
pnpm install
pnpm dev                 # API en http://localhost:3000/api

# 3. Frontend (en otra terminal)
cd frontend
pnpm install
pnpm dev                 # abrir http://localhost:5173
```

Docker Compose lee el `.env` de la raíz, que es opcional. Si el puerto 5432 está ocupado en tu máquina, crea ese `.env` en la raíz con `SIGER_DB_PORT=5433` (o el puerto que quieras) y pon el mismo valor en `DB_PORT` de `backend/.env`. Ambos archivos están en `.gitignore`, así que no afecta a los demás.

Los usuarios de prueba (`gerente`, `vendedor` y `mecanico`) están en [`db/init/002_datos_iniciales.sql`](../db/init/002_datos_iniciales.sql); la contraseña se pide al equipo.

Para borrar la base de datos y recrearla desde cero: `docker compose down -v` y luego `docker compose up -d`.

Los scripts de `db/init` se ejecutan **solo** cuando la base de datos se crea por primera vez. Si un compañero agrega un script nuevo, tienes dos opciones:

- Recrear la base con `docker compose down -v` y `docker compose up -d` (se pierden los datos locales).
- Aplicar solo el script nuevo, por ejemplo:
  `docker exec -i siger-db psql -U siger -d db_siger < db/init/003_ordenes_conformidad.sql`

Los scripts de datos de demostración son:

- `004_datos_demo_taller.sql`: carga órdenes y proformas para probar ILA-0075.
- `006_datos_demo_comprobantes.sql`: carga ventas y órdenes facturables para probar ILA-0018.
- `010_datos_demo_inventario.sql`: carga categorías y repuestos con su entrada inicial en el kardex para probar MOD-03.
- `011_repuestos_orden.sql` (esquema de ILA-0005) también asigna precio de venta a esos repuestos de demostración.
- `013_datos_demo_vinculacion.sql`: asigna repuestos a la orden de la moto 1234-AB para probar ILA-0007 (emitir su boleta en Comprobantes y luego vincularla).

### SUNAT simulada (ILA-0018)

Mientras no se elija un proveedor OSE/PSE, el backend usa `ServicioTributarioSimulado`. El gerente puede cambiar su modo desde la pantalla **Comprobantes** para demostrar cada escenario:

| Modo | Qué pasa |
|---|---|
| `NORMAL` | SUNAT acepta: MSG-62 y la transacción pasa a «comprobante emitido». |
| `CAIDO` | MSG-61: la boleta queda `PENDIENTE` y el job la reintenta sola. |
| `RESPUESTA_PERDIDA` | SUNAT la registra, pero la respuesta se pierde. Queda `POR_CONCILIAR` y el job **consulta** antes de reenviar, así que no se duplica. |
| `RECHAZAR` | Rechazo explícito. La transacción vuelve a quedar disponible. |

> Las pruebas de integración usan la misma base de datos que el backend en desarrollo. Detén el backend (`pnpm dev`) antes de ejecutar `pnpm test:integracion`, para que su job no tome los pendientes de las pruebas.

## Después de actualizar `main`

Haz esto cada vez que traigas `main` a tu rama, antes de probar:

1. Detén `pnpm dev` y ejecuta `pnpm install` en `backend/` y en `frontend/`.
2. Con la base arriba (`docker compose up -d`), aplica los scripts de la tabla que todavía no hayas aplicado, en orden de número.
3. Vuelve a levantar `pnpm dev` y prueba.

El comando se ejecuta desde cualquier carpeta y es igual en Linux y en Windows:

```bash
docker exec siger-db psql -v ON_ERROR_STOP=1 -U siger -d db_siger -f /docker-entrypoint-initdb.d/<script>.sql
```

| Script | Agregado por | Qué habilita |
|---|---|---|
| `020_personal.sql` | Integrante 2 | MOD-07 Personal: empleados y sueldos base |
| `021_pago_sueldo.sql` | Integrante 2 | MOD-07 Pagos de sueldo (`tab_pago_sueldo`, gastos de planilla para MOD-09) |
| `022_cuenta_version.sql` | Integrante 2 | MOD-01 Bloqueo optimista al editar cuentas |
| `023_cuenta_desactivacion.sql` | Integrante 2 | MOD-01 Fecha de baja al desactivar cuentas |
| `024_perfil_nombre_unico.sql` | Integrante 2 | MOD-01 Nombre de perfil único sin distinguir mayúsculas |
| `025_perfil_version.sql` | Integrante 2 | MOD-01 Bloqueo optimista al editar perfiles |
| `040_venta_repuesto.sql` | Integrante 3 | MOD-03/MOD-09 Venta de repuestos y productos más vendidos (ILA-0064) |
| `041_datos_fiscales.sql` | Integrante 3 | MOD-08 Datos fiscales con baja lógica |
| `042_comprobante_borrador.sql` | Integrante 3 | MOD-08 Comprobante en borrador, con serie y número opcionales |
| `043_alerta_stock.sql` | Integrante 3 | MOD-03 Alertas de stock mínimo; sin él fallan las salidas y entradas de stock |
| `044_conformidad_edicion.sql` | Integrante 3 | MOD-02 Conformidad editable |
| `060_proveedores.sql` | Integrante 1 | MOD-06 Proveedores |
| `061_tipos_transaccion.sql` | Integrante 1 | MOD-09 Tipos de transacción |
| `062_gastos_operativos.sql` | Integrante 1 | MOD-09 Gastos operativos |
| `063_ingresos.sql` | Integrante 1 | MOD-09 Ingresos por área |
| `064_reportes_financieros.sql` | Integrante 1 | MOD-09 Área opcional del gasto y reportes financieros |
| `065_reporte_exportacion.sql` | Integrante 1 | MOD-09 Fecha de impresión del reporte |
| `066_tipo_vehiculo.sql` | Integrante 1 | MOD-04/MOD-09 Tipo de vehículo (Moto o Motocarguero); sin él no se registran ni listan ventas de motos |
| `067_ingreso_mecanico.sql` | Integrante 1 | MOD-09 Mecánico en el ingreso de taller; sin él no se registran ingresos ni se dan de baja empleados |
| `068_datos_demo_personal.sql` | Integrante 1 | Datos demo: 2 mecánicos con sueldo vigente y su pago de noviembre de 2026 (opcional, solo para probar) |
| `069_datos_demo_ingresos_taller.sql` | Integrante 1 | Datos demo: 3 ingresos de taller de los mecánicos demo (opcional; requiere `067` y `068`) |
| `070_reporte_rendimiento.sql` | Integrante 1 | MOD-09 Rendimiento por mecánico guardado con el reporte; sin él no se generan ni se consultan reportes |

Quien agrega un script a `db/init/` suma su fila en esta tabla en el mismo Pull Request. Una base creada desde cero ya los incluye.

## Pruebas

```bash
cd backend
pnpm test                  # pruebas unitarias de los casos de uso (no requieren BD)
pnpm test:integracion  # rollback y concurrencia contra PostgreSQL (requiere docker compose up -d)
pnpm typecheck
```

```bash
cd frontend
pnpm test                  # pruebas de componentes con jsdom (no requieren backend)
pnpm build
```
