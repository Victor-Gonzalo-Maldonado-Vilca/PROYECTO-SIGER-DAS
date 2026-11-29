# SIGER — Sistema Integral de Gestión Rider

Sistema para **Moto Repuestos Rider Soluciones E.I.R.L.**, del curso Diseño y Arquitectura de Software 2026-B (UNSA), desarrollado por el equipo Dev. Siger.

## Arquitectura

La arquitectura es **N-Capas Cliente-Servidor con principios de Clean Architecture** (Arquitectura Genérica e informe del Hito 3). El stack sigue la **Vista Física v01.02**:

| Capa | Tecnología | Carpeta |
|---|---|---|
| Presentación | React 18 + Vite + Axios (SPA para la Laptop Mostrador) | `frontend/` |
| Comunicación | Express (API REST/JSON), JWT y RBAC por módulo | `backend/src/comunicacion/` |
| Aplicación | Casos de uso (clases «control» de la Vista Lógica) | `backend/src/aplicacion/` |
| Dominio | Entidades, reglas e interfaces de repositorio | `backend/src/dominio/` |
| Acceso a Datos | TypeORM: repositorios y Unidad de Trabajo (commit/rollback) | `backend/src/acceso_datos/` |
| Persistencia | PostgreSQL 15 (`db_siger`) | `db/init/*.sql` |
| Integraciones | SUNAT y job de pendientes (pendiente) | `backend/src/integraciones/` |

**Regla de dependencias:** `dominio/` no importa nada de las otras carpetas. `aplicacion/` solo importa de `dominio/`. Las implementaciones concretas (TypeORM, bcrypt, JWT) se conectan únicamente en `backend/src/main.ts`.

### Transacciones (PRO-02)

- El caso de uso delimita la transacción con `uow.ejecutar(async (repos) => { ... })`.
- `UnidadDeTrabajoTypeORM` la implementa con BEGIN, COMMIT y ROLLBACK.
- Si cualquier paso lanza un error, se revierte todo (RNF-0004).

## Requisitos

- Node.js 20 o superior
- Docker Desktop, para correr PostgreSQL 15

## Cómo ejecutar

```bash
# 1. Base de datos (la primera vez crea las tablas y los usuarios de prueba)
docker compose up -d

# 2. Backend
cd backend
cp .env.example .env        # en Windows PowerShell: copy .env.example .env
npm install
npm run dev                 # API en http://localhost:3000/api

# 3. Frontend (en otra terminal)
cd frontend
npm install
npm run dev                 # abrir http://localhost:5173
```

Si el puerto 5432 está ocupado en tu máquina, crea un `.env` en la raíz con `SIGER_DB_PORT=5433` (o el puerto que quieras) y pon el mismo valor en `DB_PORT` de `backend/.env`. Ambos archivos están en `.gitignore`, así que no afecta a los demás.

Los usuarios de prueba están en [`db/init/002_datos_iniciales.sql`](db/init/002_datos_iniciales.sql).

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

> Las pruebas de integración usan la misma base de datos que el backend en desarrollo. Detén el backend (`npm run dev`) antes de ejecutar `npm run test:integracion`, para que su job no tome los pendientes de las pruebas.

## Pruebas

```bash
cd backend
npm test                  # pruebas unitarias de los casos de uso (no requieren BD)
npm run test:integracion  # rollback y concurrencia contra PostgreSQL (requiere docker compose up -d)
npm run typecheck
```

## Avance por caso de uso

Trazabilidad: cada **educción (EDU)** es un requisito del cliente agrupado en un módulo (MOD). Cada **ilación (ILA)** es el flujo detallado de una funcionalidad de esa educción. Los **casos de uso (CU)** sin ilación propia se listan con su código del catálogo.

| Módulo | Educción | Ilación / CU | Descripción | Estado |
|---|---|---|---|---|
| MOD-01 Seguridad | EDU-0017 | — | Inicio de sesión con JWT y RBAC por módulo | ✅ |
| MOD-02 Órdenes de servicio | EDU-0001 | ILA-0001 (CU-TAL-01) | Registrar orden de servicio: cliente, moto, orden RECEPCIONADO y trazabilidad en una transacción; una sola orden activa por placa (MSG-30); N.° ORD-AAAA-XXXX anual sin huecos | ✅ |
| MOD-02 Órdenes de servicio | EDU-0001 ⚠️ | CU-TAL-03 | Actualizar avance y estado de la orden: máquina de estados, trazabilidad y bloqueo optimista por versión (RNF-0008) | ✅ |
| MOD-02 Órdenes de servicio | EDU-0002 | ILA-0005 (CU-TAL-05 + CU-TAL-09) | Imputar repuestos a la orden (Recepcionado o En Proceso): grilla temporal TBL-02 y, al guardar, en **una** transacción se bloquea cada producto, se verifica y descuenta el stock, se registra la salida del kardex vinculada a la orden y el renglón en tab_DOR con el precio de venta vigente. Si un solo repuesto no alcanza, no se guarda ninguno; nunca stock negativo aunque dos órdenes pidan a la vez (RNF-0008). Aviso de stock mínimo (MSG-170) y la orden aparece en el kardex | ✅ |
| MOD-02 Órdenes de servicio | EDU-0002 | ILA-0006 (CU-TAL-06) | Modificar repuestos asignados: ajustar la cantidad o retirar el repuesto (cantidad 0). Por cada cambio ΔStock = nueva − previa: si sube, se descuenta con CU-TAL-09; si baja, se devuelve al almacén con una entrada en el kardex vinculada a la orden (RN-TAL-12); tab_DOR se actualiza o se borra. Todo en una transacción, con bloqueo optimista por la cantidad que el usuario vio | ✅ |
| MOD-02 Órdenes de servicio | EDU-0002 | ILA-0007 (CU-TAL-08) | Vincular comprobante (solo el Gerente): la orden Finalizado con al menos un servicio y un repuesto busca el comprobante **ya emitido** en MOD-08 («Pendiente de Facturación» si no hay); al confirmar, en una transacción se guarda el vínculo (`tab_os.comprobante_id`, único por RN-TAL-17), la orden pasa a Entregado y se registra la trazabilidad. Dos confirmaciones simultáneas no duplican nada | ✅ |
| MOD-02 Órdenes de servicio | EDU-0019 | ILA-0075 | Conformidad de servicio con firma PAD-01: INSERT tab_CS + UPDATE tab_OS + historial en una transacción | ✅ |
| MOD-04 Ventas | EDU-0004 | ILA-0012 | Registrar venta de moto: transacción atómica Tab_moto + Tab_venta_moto + auditoría. Incluye el precio de venta obligatorio (IGV incluido), una **adición al catálogo**: ILA-0012 no lo pide, pero ILA-0018 necesita el monto | ✅ |
| MOD-04 Ventas | EDU-0004 | CU-VEN-08 | Actualizar venta de moto (solo Gerente): datos, motor/chasis únicos excluyendo la propia moto, precio; bloqueada con comprobante (MSG-51) | ✅ |
| MOD-04 Ventas | EDU-0004 | ILA-0017 (CU-VEN-10) | Asociar cliente a venta de moto: búsqueda por DNI/RUC/nombre, solo clientes fiscales, SIN_CLIENTE → CON_CLIENTE con bloqueo optimista | ✅ |
| MOD-03 Inventario | EDU-0009 | CU-INV-01 a CU-INV-03 (ILA-0035 a ILA-0038) | Categorías: registrar, actualizar y eliminar (solo el Gerente). Subcategoría Repuesto/Accesorio obligatoria en Repuestos y Accesorios (MSG-105), nombre único sin distinguir mayúsculas (MSG-106) y sin borrado si tiene productos (RN-INV-04) | ✅ |
| MOD-03 Inventario | EDU-0013 | CU-INV-04 a CU-INV-06 (ILA-0053 a ILA-0055) | Entrada de producto existente o nuevo con código de barras único y stock mínimo (MSG-165), salida a mecánico o cliente sin stock negativo aunque sea simultánea (MSG-168, RNF-0008) con aviso de stock mínimo (MSG-170), y kardex por producto. Stock y movimiento en una sola transacción (RN-INV-05) | ✅ |
| MOD-04 Ventas | EDU-0021 | ILA-0083 a ILA-0086 (CU-VEN-01 a CU-VEN-04) | Proformas: registrar (orden o solo cliente; repuestos con precio vigente o ajustado, servicios en texto libre, carga de repuestos de tab_DOR), consultar con filtros, actualizar solo Pendiente sin comprobante (MSG-15/MSG-16, bloqueo optimista; aprobar pasa la orden a Por Entregar), eliminar solo el Gerente (no Aprobada). Una proforma activa por orden | ✅ |
| MOD-05 Clientes | EDU-0020 | CU-CLI-01 a CU-CLI-05 (ILA-0079 a ILA-0082) | Registrar (MSG-101; documento único MSG-102 también ante registros simultáneos), consultar con filtro de estado (MSG-103), actualizar con bloqueo optimista (MSG-104), inhabilitar solo el Gerente con baja lógica (MSG-105) y bloqueo si tiene operaciones pendientes (MSG-106), e historial de vehículos, órdenes, proformas y comprobantes. Un cliente inactivo no puede abrir órdenes ni asociarse a ventas. **Adición**: reactivar cliente | ✅ |
| MOD-08 Comprobantes de pago | EDU-0005 | ILA-0018 | Emitir boleta a persona natural: outbox, job de reintentos, conciliación y correlativo sin huecos (PRO-03 y PRO-04), con SUNAT simulada. Desde ILA-0007, la boleta de una orden ya no la pasa a Entregado: queda Finalizado hasta vincularla | ✅ |

> ⚠️ Pendientes de confirmar con el equipo:
> - Si CU-TAL-03 pertenece a EDU-0001 o a EDU-0002 (ambas son de MOD-02).
> - MOD-03: el «margen de holgura» del semáforo (CU-INV-08) no tiene valor en la ficha; se usa 1.5 (ámbar hasta 50 % por encima del mínimo). La Vista Lógica modela la subcategoría como relación reflexiva entre categorías, pero la ficha FD-DCU-03 la define como Repuesto/Accesorio; se siguió la ficha. Los códigos MSG-103 a MSG-106 se repiten entre las fichas de Clientes y de Categorías. Las alertas persistentes (CU-INV-07, CU-INV-09 y CU-INV-10, EDU-0012) quedan pendientes.
> - ILA-0005: la Vista Lógica (Tabla 10) dice que el Producto guarda el **precio de venta**, pero la ficha FD-DCU-03 no tiene ningún campo de precio. Se agregó `precio_venta` a `tab_producto` (script 011), un campo opcional «Precio de venta» al dar de alta un producto (sin código INP en la ficha) y la columna Precio en TBL-47. Falta un caso de uso para cambiar el precio de un producto existente. tab_DOR guarda el precio unitario del momento de la imputación (Tabla 9: «cantidad y precio»).
> - ILA-0005: la ficha CU-TAL-05 descuenta el stock al agregar cada fila (BTN-11), pero RN-TAL-19 exige que el descuento y el detalle de la orden sean atómicos. Se descuenta todo junto al presionar BTN-13 «Guardar repuestos»; así, cancelar (flujo 8.a) no deja stock descontado. Si se imputa otra vez un repuesto que ya está en la orden, se suma la cantidad a su renglón.
> - ILA-0006: se asume que CU-TAL-06 corresponde a ILA-0006 por el orden de la Tabla 6 (EDU-0002 → ILA-0005 a ILA-0007); falta confirmarlo en el catálogo. La ficha no tiene código para el botón «Guardar cambios» ni MSG para sus errores; se usan `ORDEN-SIN-REPUESTOS` (flujo 2.b) y `REPUESTOS-MODIFICADOS` (otro usuario cambió la cantidad mientras se editaba).
> - ILA-0005: la ficha no da códigos MSG para orden cerrada, repuesto duplicado ni stock insuficiente; se usan `ORDEN-NO-ADMITE-REPUESTOS`, `REPUESTO-DUPLICADO` y `STOCK-INSUFICIENTE`. La orden `POR_ENTREGAR` tampoco admite repuestos (RN-TAL-10 solo nombra Recepcionado y En Proceso).
> - ILA-0007: se siguió la ficha ILA-0007 v02.00 (07/06/26) y CU-TAL-08: la vinculación es manual y la orden queda Finalizado («Pendiente de Facturación») hasta confirmarla. Por eso **se quitó el paso automático de ILA-0018** que pasaba la orden a Entregado al aceptarse la boleta. El diagrama de estados de la orden decía «Vincular comprobante» en esa transición; conviene uniformarlo.
> - ILA-0007: tab_DS (detalle de servicios) no existe; los servicios se toman de la proforma aprobada (tab_DP, tipo SERVICIO). La boleta de una orden se arma hoy con los ítems de la proforma, no con los repuestos de tab_DOR, así que sus montos pueden diferir; la vinculación valida que el comprobante esté EMITIDO, sea de esa orden y del mismo cliente, y muestra ambos lado a lado. Unificar ambos orígenes queda para el módulo de proformas (ILA-0083 a ILA-0086). La ficha no numera sus MSG («MSG-xx»); se usan `PENDIENTE-FACTURACION`, `ORDEN-SIN-PARTIDAS`, `ORDEN-NO-FINALIZADA`, `ORDEN-YA-VINCULADA`, `COMPROBANTE-CAMBIO` y `COMPROBANTE-OTRO-CLIENTE`.
> - Proformas: no existe catálogo de servicios con tarifas (SEL-08); los servicios se escriben a mano con su costo. Se siguió CU-VEN-01 (más reciente) al permitir proformas solo con cliente; ILA-0083 exige orden.
> - MOD-05: la ficha FD-DCU-05 tiene 5 casos de uso y el catálogo 4 ilaciones (ILA-0079 a ILA-0082); falta la correspondencia exacta. La ficha menciona CE y Pasaporte, pero se siguió la Vista Lógica (solo DNI y RUC). El perfil Mecánico no tiene MOD-05, aunque la ficha nombra al recepcionista de taller como actor.

## Cómo agregar un caso de uso nuevo

1. **Dominio:** crea la entidad y sus reglas en `dominio/<modulo>/`, y la interfaz del repositorio.
2. **Aplicación:** crea el caso de uso en `aplicacion/<modulo>/`. Si escribe datos, usa `uow.ejecutar`.
3. **Acceso a datos:** agrega el `EntitySchema` en `esquemas.ts`, el repositorio TypeORM, y regístralo en `UnidadDeTrabajoTypeORM`.
4. **Persistencia:** crea un script nuevo `db/init/00X_*.sql`. No modifiques los scripts anteriores.
5. **Comunicación:** agrega la ruta en `rutas.ts` con `requiereModulo('MOD-0X')`.
6. **Composición:** conecta todo en `main.ts`.
7. **Pruebas:** agrega `*.test.ts` junto al caso de uso.

## Flujo de trabajo con Git

- Crea una rama por tarea: `feature/mod04-proformas`, `feature/ila-0075-conformidad`, etc.
- Usa commits pequeños que citen el código del catálogo, por ejemplo: `feat(MOD-04): ILA-0012 registrar venta de moto`.
- Integra a `main` mediante un Pull Request. `main` siempre debe compilar y pasar `npm test`.
