# 0010 — PDF de reportes generado en el navegador

- **Estado:** Propuesta
- **Fecha:** 2026-12-09

## Contexto

Exportar PDF abría el diálogo de impresión del navegador. El navegador no informa si en ese diálogo se eligió Guardar o Cancelar (`afterprint` llega en ambos casos), así que el sistema no podía mostrar MSG-143 solo cuando el archivo se guardaba. Preguntarle al usuario después del diálogo se rechazó por confuso (S30).

## Decisión

Exportar PDF genera el archivo en el navegador con `html2canvas-pro` 2.x (captura la misma hoja de la vista, con soporte de colores `oklch`) y `jspdf` 4.x (arma un A4 de varias páginas sin partir filas ni bloques). Se registra la exportación en el servidor, se descarga `REP-XXXX.pdf` y solo entonces aparece MSG-143. Ambas librerías se cargan bajo demanda desde `frontend/src/lib/pdf.ts`. Imprimir sigue usando el diálogo del navegador, sin mensaje ni registro. Reemplaza la frase de 0009 que descartaba estas librerías.

## Consecuencias

- A favor: el mensaje de éxito es verdadero; el PDF es igual a la hoja en pantalla; no cambia el backend; el resto de la aplicación no carga las librerías.
- En contra: dos dependencias nuevas (`jspdf` trae `core-js`, cuyo script de instalación se bloquea en `pnpm-workspace.yaml`); el PDF es una imagen, así que su texto no se puede seleccionar ni buscar; Imprimir no queda registrado porque el navegador no confirma la impresión.
