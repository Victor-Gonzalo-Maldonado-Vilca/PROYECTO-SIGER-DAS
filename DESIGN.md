# DESIGN.md — Sistema visual de SIGER

Fuente única de las decisiones visuales de la interfaz. Reemplaza a `DESIGN_SYSTEM.md`. Referencia viva: [Docs/diseno/guia-visual.html](Docs/diseno/guia-visual.html). Decisiones: [ADR 0006](Docs/adr/0006-sistema-visual-notion-con-inter.md), [0007](Docs/adr/0007-tailwind-y-shadcn.md), [0008](Docs/adr/0008-paleta-de-comandos.md).

## 1. Dirección

SIGER es un ERP de mostrador para un taller y tienda de motos: se usa todo el día, en una laptop, bajo luz de local. La interfaz sigue el lenguaje de Notion: mucho blanco, grises cálidos, tipografía como jerarquía principal y color solo donde trabaja.

| Principio | Qué significa en la pantalla |
|---|---|
| La tarea primero | Navegación, filtros y tablas estándar; nada que haya que aprender |
| Color con función | Azul solo en acción primaria, enlace, selección y foco; los estados usan etiquetas pastel |
| Jerarquía por tipografía | Peso y tamaño ordenan; bordes y sombras son mínimos |
| Densidad equilibrada | Filas de 40px y texto de 14px: muchos datos sin apretar |
| Movimiento que informa | 150-200ms, solo para cambios de estado; respeta `prefers-reduced-motion` |

Modo de superficie: **Operate**. Tipo de dirección: fijada por el usuario (estilo Notion, Inter, azul), sin tirada de conceptos.

## 2. Color

Estrategia **Restrained**: neutros cálidos más un acento. Los tokens siguen los nombres de shadcn/ui; en código viven como variables CSS en `frontend/src/index.css` y Tailwind los expone (`bg-background`, `text-muted-foreground`, …).

### Tokens base

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--background` | `#FFFFFF` | `#191919` | Lienzo de la página |
| `--foreground` | `#37352F` | `#E6E6E4` | Texto principal |
| `--sidebar` | `#F8F8F7` | `#202020` | Sidebar y paneles laterales |
| `--card` / `--popover` | `#FFFFFF` | `#252525` | Tarjetas, menús, modales |
| `--muted` | `#F1F1EF` | `#2A2A2A` | Fondos suaves, recuadro de ícono, skeleton |
| `--muted-foreground` | `#6F6E69` | `#9B9A97` | Texto secundario, descripciones, placeholders |
| `--accent` | `rgba(55,53,47,0.06)` | `rgba(255,255,255,0.055)` | Hover de filas e ítems |
| `--border` | `#E9E9E7` | `#2F2F2F` | Bordes y divisores |
| `--input` | `#DFDFDC` | `#373737` | Borde de campos |
| `--primary` | `#1F74D0` | `#1F74D0` | Botón primario (texto blanco) |
| `--primary-hover` | `#1A63B3` | `#1A63B3` | Hover del primario (6.0:1 con blanco) |
| `--link` | `#1F74D0` | `#5AA5F0` | Enlaces y texto de acción |
| `--ring` | `rgba(31,116,208,0.40)` | `rgba(90,165,240,0.45)` | Anillo de foco de 3px |
| `--selection` | `rgba(31,116,208,0.14)` | `rgba(90,165,240,0.22)` | Fila o ítem seleccionado, `::selection` |
| `--destructive` | `#C9372C` | `#C9372C` | Fondo de acciones destructivas (hover `#B5302A`) |
| `--destructive-text` | `#C9372C` | `#F2857B` | Texto y borde de error |

El azul de marca de Notion (`#2383E2`) da 3.9:1 con texto blanco; por eso el primario se oscurece a `#1F74D0` (4.7:1).

### Contraste medido (WCAG 2.2)

| Par | Ratio | Mínimo |
|---|---|---|
| `--foreground` sobre `--background` (claro) | 12.3:1 | 4.5 |
| `--muted-foreground` sobre `--background` (claro) | 5.1:1 | 4.5 |
| `--muted-foreground` sobre `--sidebar` (claro) | 4.8:1 | 4.5 |
| Blanco sobre `--primary` | 4.7:1 | 4.5 |
| Blanco sobre `--destructive` | 5.2:1 | 4.5 |
| `--destructive-text` sobre `--background` (oscuro) | 7.1:1 | 4.5 |
| `--foreground` sobre `--background` (oscuro) | 14.1:1 | 4.5 |
| `--muted-foreground` sobre `--sidebar` (oscuro) | 5.8:1 | 4.5 |
| `--link` sobre `--background` (oscuro) | 6.8:1 | 4.5 |
| Texto de etiqueta sobre su fondo (todas, ambos temas) | ≥ 6.5:1 | 4.5 |

### Etiquetas de estado (estilo Notion)

Fondo pastel y texto del mismo tono. Cada estado del dominio se asigna a un tono fijo (sección 8).

| Tono | Claro fondo / texto | Oscuro fondo / texto |
|---|---|---|
| gris | `#E3E2E0` / `#32302C` | `#373737` / `#D4D4D4` |
| café | `#EEE0DA` / `#442A1E` | `#4A3228` / `#E7C9B9` |
| naranja | `#FADEC9` / `#49290E` | `#5C3B23` / `#F2C9A7` |
| amarillo | `#FDECC8` / `#402C1B` | `#564328` / `#F0D9A6` |
| verde | `#DBEDDB` / `#1C3829` | `#243D30` / `#B4DDC3` |
| azul | `#D3E5EF` / `#183347` | `#143A4E` / `#A8D2EC` |
| morado | `#E8DEEE` / `#412454` | `#3C2D49` / `#D6BFE6` |
| rosa | `#F5E0E9` / `#4C2337` | `#4E2C3C` / `#EDBCD2` |
| rojo | `#FFE2DD` / `#5D1715` | `#522E2A` / `#F5BDB6` |

### Gráficos

Series en orden fijo (nunca rotado ni por ranking): `--chart-1` a `--chart-5`. Validadas con el validador de la skill `dataviz` (CVD ΔE ≥ 11 y visión normal ≥ 20 entre vecinos, en ambos temas). En claro, las series 2-5 quedan bajo 3:1 sobre blanco: todo gráfico lleva leyenda o etiquetas visibles y su tabla de datos. Los colores de estado (verde, rojo) no se usan como serie. Componente: `componentes/ui/chart.tsx` (shadcn sobre `recharts`, ADR 0009).

| Serie | Claro | Oscuro |
|---|---|---|
| 1 (azul, primaria) | `#1F74D0` | `#338CED` |
| 2 (naranja) | `#F47230` | `#E76624` |
| 3 (aguamarina) | `#00B894` | `#00A888` |
| 4 (amarillo) | `#F2A600` | `#D28E05` |
| 5 (magenta) | `#EE7FAC` | `#E24D8B` |

### Temas

Claro, oscuro y **sistema** (por defecto). La clase `.dark` en `<html>` activa el oscuro (en los artefactos HTML se usa `data-tema`, porque el visor de claude.ai controla `data-theme`); el selector guarda la elección en `localStorage` (`siger-tema`). El navegador también se tematiza: `::selection`, `caret-color`, barras de desplazamiento finas y `color-scheme`.

## 3. Tipografía

Una sola familia: **Inter Variable** (`@fontsource-variable/inter`), servida desde el propio bundle. Respaldo: `ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`. Números de tablas y montos con `font-variant-numeric: tabular-nums`.

Escala sobre una grilla de 4px: cada tamaño e interlineado es múltiplo de 4.

| Token | Tamaño / interlineado | Peso | Tracking | Uso |
|---|---|---|---|---|
| `text-xs` | 12 / 16px | 500 | 0 | Etiquetas de estado, ayudas, encabezados de grupo del sidebar |
| `text-sm` | 14 / 20px | 400-500 | 0 | Texto de interfaz, tablas, botones, inputs |
| `text-base` | 16 / 24px | 400 | 0 | Párrafos y descripciones largas |
| `text-lg` | 20 / 28px | 600 | -0.01em | Título de sección, título de modal |
| `text-xl` | 24 / 32px | 600 | -0.015em | Título de panel, cifra destacada |
| `text-2xl` | 32 / 40px | 700 | -0.02em | Título de página |

Reglas: títulos con `text-wrap: balance`; prosa con medida máxima de 70ch; nada de mayúsculas sostenidas salvo siglas (RUC, SUNAT).

## 4. Espaciado, forma y elevación

Espaciado en múltiplos de 4px: `4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64`. Más espacio sobre un título que debajo.

| Elemento | Medida |
|---|---|
| Input, select, botón por defecto | Alto 36px, padding horizontal 12px |
| Botón pequeño (barras de tabla) | Alto 28px, padding 8px |
| Fila de tabla | 40px |
| Ítem de sidebar | 28px, padding 8px, ícono de 16px |
| Sidebar | 248px abierto; 0px en móvil (hoja deslizable) |
| Contenido | Máximo 1200px, padding 24px (móvil 16px) |

| Radio | Valor | Uso |
|---|---|---|
| `--radius-sm` | 6px | Ítems de menú, chips de filtro, ítems de sidebar |
| `--radius-md` | 8px | Botones, inputs, selects |
| `--radius-lg` | 12px | Tarjetas, modales, popovers, paneles |
| `--radius-full` | 9999px | Etiquetas de estado, avatares |

| Sombra | Valor (claro) | Uso |
|---|---|---|
| `--shadow-sm` | `0 1px 2px rgba(15,15,15,0.06)` | Botón secundario, tarjeta en reposo |
| `--shadow-md` | `0 4px 12px rgba(15,15,15,0.08), 0 0 0 1px rgba(15,15,15,0.04)` | Popover, menú, Ctrl+K |
| `--shadow-lg` | `0 12px 32px rgba(15,15,15,0.12), 0 0 0 1px rgba(15,15,15,0.05)` | Modal, menú móvil |

En oscuro las sombras usan `rgba(0,0,0,0.4-0.6)` y el borde de 1px pasa a `rgba(255,255,255,0.06)`.

## 5. Íconos

**Lucide** (`lucide-react`), trazo 1.75px, 16px en interfaz y 20px en el recuadro del encabezado. Nunca emoji ni glifos Unicode como ícono. Botón solo-ícono: 28px o 36px, con `aria-label` y tooltip.

## 6. Movimiento

| Caso | Duración | Curva |
|---|---|---|
| Hover y press de botón | 120ms | `ease-out` |
| Popover, menú, tooltip | 150ms | `cubic-bezier(0.23, 1, 0.32, 1)`, fade + scale desde 0.97 con origen en el disparador |
| Modal y Ctrl+K | 200ms | igual; salida en 150ms |
| Menú móvil (hoja) | 240ms | igual, desplazamiento desde el borde |
| Skeleton | 1.4s en bucle | brillo lineal |

Press: `scale(0.98)`. Sin animaciones al cargar la página ni en acciones de teclado repetidas. Con `prefers-reduced-motion: reduce`, todo pasa a un fade de 100ms o a corte directo.

## 7. Componentes (diseño atómico)

Ninguna pantalla define estilos propios: compone estos componentes con los tokens.

| Nivel | Componentes | Ubicación |
|---|---|---|
| Átomos | Button, Input, Textarea, NativeSelect, Checkbox, RadioGroup, Switch, Label, Badge, Avatar, Separator, Skeleton, Tooltip, Kbd | `frontend/src/componentes/ui/` (shadcn) |
| Moléculas | Campo (etiqueta + control + ayuda + error), Buscador, EtiquetaEstado, MenuAcciones, EstadoVacio, BotonNuevo, BotonBuscar, BotonLimpiarFiltros | `frontend/src/componentes/` |
| Organismos | Sidebar, Breadcrumb, EncabezadoPagina, TablaDatos (orden, filtros, paginación, selección), Dialogo, DialogoDetalle, DialogoFormulario, DialogoConfirmacion, PaletaComandos, SelectorTema, Pestanas, Alerta, Toaster | `frontend/src/componentes/` |
| Plantilla | PlantillaPantalla: breadcrumb + encabezado + barra de herramientas + contenido | `frontend/src/componentes/` |

### Estados obligatorios

Todo control interactivo define: reposo, hover, foco visible (anillo de 3px con `--ring`), activo, deshabilitado (opacidad 50% y sin puntero), cargando (spinner en el botón y texto que nombra la acción) y error (borde y mensaje en `--destructive-text`).

### Variantes de botón

| Variante | Aspecto | Uso |
|---|---|---|
| `default` | Fondo `--primary`, texto blanco | Una acción primaria por vista |
| `secondary` | Fondo `--card`, borde `--input`, `--shadow-sm` | Acciones secundarias |
| `ghost` | Sin fondo; hover `--accent` | Barras de herramientas, ítems |
| `destructive` | Fondo `--destructive`, texto blanco | Eliminar, anular |
| `link` | Texto `--link`, subrayado al hover con offset de 3px | Navegación en línea |

## 8. Patrón de pantalla

```
┌ Sidebar ──────┬ Inventario / Repuestos              [Acciones] ┐
│ [S] SIGER   ⌄ │                                                │
│ Buscar   ⌘K   │ [▣] Inventario                     [+ Nuevo]   │
│ Favoritos     │     Stock de repuestos y motos.                │
│ Ventas        │ ── Pestañas ─────────────────────────────────  │
│ Taller        │ [Buscar…] [Filtro ▾] [Filtro ▾]                │
│ Inventario    │ ┌ TablaDatos ────────────────────────────────┐ │
│ Finanzas      │ │ fila 40px · etiquetas de estado            │ │
│ Personal      │ └────────────────────────────────────────────┘ │
│ ─ Usuario     │                                                │
└───────────────┴────────────────────────────────────────────────┘
```

- **Sidebar** colapsable (Ctrl+\\): logo y espacio arriba, búsqueda que abre Ctrl+K, favoritos, grupos por área (Ventas, Taller, Inventario, Finanzas, Personal y seguridad) y usuario con su rol abajo. Plegado queda una columna de 56px con el logo, los íconos de cada pantalla separados por grupo, la actual marcada y su nombre en un tooltip a la derecha. En menos de 768px se vuelve una hoja deslizable.
- **Breadcrumb** arriba a la izquierda y acciones de página arriba a la derecha.
- **Encabezado:** ícono Lucide de 20px en recuadro `--muted` de 40px con radio 10px, título `text-2xl`, descripción `text-sm` en `--muted-foreground`, acción primaria a la derecha.
- **Ctrl+K:** paleta de comandos (`cmdk`) para saltar a cualquier pantalla y a acciones frecuentes.
- **Alta:** un único `BotonNuevo` ("+ Nuevo cliente", "+ Nueva proforma") en las acciones del encabezado; siempre abre un modal, nunca un formulario en línea.
- **Filtros:** `BotonBuscar` (primario con lupa, "Buscando…" mientras carga) y `BotonLimpiarFiltros` (fantasma, ícono y el texto "Limpiar filtro" de BTN-16); ninguna pantalla arma su propio Buscar o Limpiar.
- **Acciones de fila:** todas en `MenuAcciones` ("⋯"), cada una con su ícono: Ver `EyeIcon`, Editar `PencilIcon`, Eliminar `Trash2Icon` (destructiva, al final y separada).
- **Modales para todo:** sin paneles laterales. `Dialogo` tiene encabezado (ícono en recuadro `--muted` de 36px, título, estado y descripción) y pie fijos con borde superior y fondo `--muted` al 40%; solo el cuerpo se desplaza. Relleno horizontal de 16px en móvil y 24px desde `sm`.
  - Regla del modal (S27): todo modal lleva ícono; ancho `normal` (512px) para confirmaciones y formularios cortos, `amplio` (672px) para formularios en dos columnas, detalles y comprobantes, `extra` (896px) para tablas editables; el contenido largo va en secciones con subtítulo; montos siempre con `soles()` de `lib/formato.ts` ("S/ 5,490.00").
  - `DialogoDetalle`: solo lectura; secciones con título en versalitas y `dl` en dos columnas; un valor vacío se muestra como "—".
  - `DialogoFormulario`: alta y edición; cuerpo y pie son un solo `form` (Enter envía), el foco va al primer campo, Cancelar y Guardar se bloquean mientras se guarda y el error general aparece al final del cuerpo.
  - `DialogoConfirmacion`: `alertdialog` con el foco en Cancelar; botón destructivo por defecto con triángulo de alerta; si no es destructiva, ícono propio (`SendIcon` para enviar) o signo de pregunta.
  - `DialogoComprobante`: vista previa o confirmación de un comprobante; muestra `DocumentoComprobante` (la hoja impresa) en un modal `amplio` con `ReceiptIcon`; en vista previa el número lleva "Referencial" y el pie explica cuándo se vuelve definitivo.
- **Éxito:** toast de Sonner (`toast.success`) abajo a la derecha, 4s; los errores siguen en línea con `Alerta`.
- **Sin códigos del catálogo:** ningún texto visible muestra `MSG-`, `CHK-`, `INP-`, `SEL-`, `TBL-`, `LBL-`, `ILA-` ni el `codigo` de un error; el texto del mensaje se copia literal.

### Estados del dominio y tonos

| Dominio | Estado → tono |
|---|---|
| Semáforo de stock | Verde → verde · Ámbar → amarillo · Rojo → rojo · Sin configurar → gris (nombres del requisito LBL-33) |
| Alerta de stock | Activa → rojo · Resuelta automáticamente → verde · Desactivada manualmente → gris |
| Movimiento de kardex | Entrada → verde · Salida → azul |
| Orden de servicio | Registrada → gris · En proceso → azul · Terminada → verde · Anulada → rojo |
| Comprobante (SUNAT) | Pendiente → amarillo · Aceptado → verde · Rechazado → rojo · Reintentando → naranja |
| Proforma | Vigente → azul · Vencida → gris · Convertida → morado |
| Usuario | Activo → verde · Inactivo → gris |

## 9. Ícono del sistema

Monograma "S" geométrico de trazo redondeado que sugiere una ruta, dentro de un cuadrado de esquinas suaves. Archivos en `Docs/diseno/marca/`: `siger-icono-claro.svg`, `siger-icono-oscuro.svg` y `favicon.svg`, que cambia con `prefers-color-scheme`. Legible desde 16px.

## 10. Reglas para escribir interfaz

1. Antes de tocar UI, carga las skills `shadcn`, `impeccable`, `better-ui` y `emil-design-eng` (ver `AGENTS.md`).
2. Colores solo por token; ningún hexadecimal en un componente.
3. Textos `MSG-*` copiados literalmente del requisito, sin mostrar el código.
4. Revisa en 375, 768 y 1280px, en claro y oscuro, antes de entregar.
5. Ocultar un botón no es seguridad: el backend valida el permiso.
