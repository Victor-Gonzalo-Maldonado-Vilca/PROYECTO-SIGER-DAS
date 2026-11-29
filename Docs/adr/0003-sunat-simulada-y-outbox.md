# 0003 — SUNAT simulada y envío con outbox

- **Estado:** Aceptada
- **Fecha:** registrada el 2026-11-29 (PRO-03 y PRO-04).

## Contexto

Aún no se elige un proveedor OSE/PSE. Además, SUNAT puede estar caída o perder la respuesta de un comprobante que sí recibió.

## Decisión

El dominio define el puerto `ServicioTributario` y se usa `ServicioTributarioSimulado`. La emisión guarda el comprobante y su pendiente en una transacción; un job envía fuera de ella, toma pendientes con `FOR UPDATE SKIP LOCKED`, consulta antes de reenviar si el resultado es incierto y deja `REVISION_REQUERIDA` tras 5 intentos.

## Consecuencias

- A favor: se demuestran los escenarios de falla sin proveedor y no se duplican comprobantes.
- En contra: no hay envío real a SUNAT y el usuario puede ver un comprobante `PENDIENTE`.
- Antes del adaptador real hay que verificar los puntos de [integraciones/LEEME.md](../../backend/src/integraciones/LEEME.md).
