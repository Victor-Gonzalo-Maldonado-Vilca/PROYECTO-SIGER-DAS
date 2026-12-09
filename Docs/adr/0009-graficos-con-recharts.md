# 0009 — Gráficos con shadcn/ui Chart y recharts

- **Estado:** Propuesta
- **Fecha:** 2026-12-09

## Contexto

Reportes financieros y estadísticas de ventas muestran cifras por período que hoy se leen como barras de proporción hechas a mano. El rediseño pide gráficos mejor definidos, coherentes con shadcn/ui y que se impriman igual que en pantalla (S19, S20).

## Decisión

Usar el componente Chart de shadcn/ui (`componentes/ui/chart.tsx`, escrito a mano) sobre la dependencia `recharts` 3.x. Los colores salen de los tokens `--chart-1` a `--chart-5` de `DESIGN.md`, en orden fijo y validados para daltonismo. Cada gráfico se acompaña de su tabla de datos. La exportación a PDF es la impresión del navegador sobre la misma vista; no se agregan `jspdf` ni `html2canvas`.

## Consecuencias

- A favor: gráficos accesibles con tooltip y leyenda, temas claro y oscuro con los mismos tokens, impresión idéntica a la pantalla.
- En contra: una dependencia nueva (`recharts`, con sus dependencias) que aumenta el bundle; se mitiga cargando las pantallas de reportes por separado.
