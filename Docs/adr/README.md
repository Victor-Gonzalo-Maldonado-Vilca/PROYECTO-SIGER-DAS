# Decisiones de arquitectura (ADR)

Un ADR registra una decisión que costaría cambiar: qué se decidió, por qué y qué implica.

| N.° | Decisión | Estado |
|---|---|---|
| [0001](0001-n-capas-con-principios-clean.md) | N-Capas Cliente-Servidor con principios de Clean Architecture | Aceptada |
| [0002](0002-unidad-de-trabajo.md) | Transacciones con Unidad de Trabajo | Aceptada |
| [0003](0003-sunat-simulada-y-outbox.md) | SUNAT simulada y envío con outbox | Aceptada |
| [0004](0004-adopcion-gradual-de-librerias.md) | Adopción gradual de Zod, TanStack Query y Zustand | Aceptada |
| [0005](0005-pnpm.md) | pnpm como gestor de paquetes | Aceptada |
| [0006](0006-sistema-visual-notion-con-inter.md) | Sistema visual estilo Notion con Inter | Propuesta |
| [0007](0007-tailwind-y-shadcn.md) | Tailwind CSS y shadcn/ui como base de componentes | Propuesta |
| [0008](0008-paleta-de-comandos.md) | Paleta de comandos Ctrl+K | Propuesta |
| [0009](0009-graficos-con-recharts.md) | Gráficos con shadcn/ui Chart y recharts | Propuesta |
| [0010](0010-pdf-de-reportes-en-el-navegador.md) | PDF de reportes generado en el navegador | Propuesta |

## Agregar un ADR

1. Copia [plantilla.md](plantilla.md) como `000N-titulo-corto.md`.
2. Completa las secciones en menos de una página.
3. Agrégalo a esta tabla e inclúyelo en el mismo Pull Request que aplica la decisión.

Un ADR aceptado no se reescribe: si la decisión cambia, se crea otro y el anterior pasa a «Reemplazada por 000N».
