# Sistema de diseño de SIGER

Todo el estilo vive en [`frontend/src/estilos.css`](frontend/src/estilos.css): CSS plano, sin librería de componentes. Antes de crear una clase, busca aquí si ya existe.

## Tokens

### Color (variables en `:root`)

| Variable | Valor | Uso |
|---|---|---|
| `--primario` | `#c8102e` | Botón principal, foco, pestaña activa |
| `--primario-oscuro` | `#a00d25` | Hover del botón principal |
| `--fondo` | `#f4f5f7` | Fondo de la página |
| `--superficie` | `#ffffff` | Tarjetas |
| `--texto` | `#1d2330` | Texto y barra superior |
| `--sutil` | `#667085` | Texto secundario y encabezados de tabla |
| `--borde` | `#d9dde3` | Bordes y separadores |
| `--exito-fondo` / `--exito-texto` | `#e7f6ec` / `#1e6b3a` | Éxito |
| `--error-fondo` / `--error-texto` | `#fdecec` / `#a1251b` | Error |

### Tonos de estado sin variable

| Tono | Fondo / texto | Uso |
|---|---|---|
| Ámbar | `#fff4e0` / `#8a5a00` | Pendiente, alerta |
| Azul | `#e6f0fb` / `#1f4f8a` | En curso, informativo |
| Violeta | `#f1e8fb` / `#5b2a8a` | Por entregar |
| Gris | `#eef0f3` / `--sutil` | Neutro, inactivo, cancelado |

Si usas ámbar o azul en una clase nueva, primero conviértelo en variable.

### Tipografía

Fuente del sistema: `system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`.

| Nivel | Tamaño | Peso |
|---|---|---|
| Texto base y controles | heredado (16px) | 400; botones 600 |
| Etiquetas y tablas | `0.9rem` | etiquetas 600 |
| Acciones compactas y subtítulos | `0.85rem` | 600 |
| Estados (pastillas) | `0.8rem` | 400 |

### Espaciado y forma

No hay variables de espaciado; usa estos valores y no inventes otros.

| Escala | Uso |
|---|---|
| `0.35rem` | Etiqueta con su campo |
| `0.5rem` | Controles en línea |
| `0.75rem` | Entre botones, bajo títulos |
| `1rem` | Columnas del formulario, separación de bloques |
| `1.25rem` | Relleno y margen de tarjetas |

| Forma | Valor |
|---|---|
| Radio de controles | `6px` |
| Radio de tarjetas y modales | `8px` |
| Radio de pastillas | `999px` |
| Ancho máximo del contenido | `1200px` |
| Corte para pantallas angostas | `700px` |

## Componentes base

| Necesito | Clases |
|---|---|
| Bloque de contenido | `tarjeta` (`vista-previa` para resaltarla) |
| Título con acción a la derecha | `encabezado` |
| Formulario en columnas | `rejilla` + `label` que envuelve el control |
| Campo con error | `label.invalido` + `aria-invalid` |
| Botón principal / secundario | `button` / `button.secundario` (`enlinea` para compacto) |
| Fila de botones | `acciones` (`izquierda` para alinear a la izquierda) |
| Mensaje | `mensaje exito`, `mensaje error`, `mensaje alerta` |
| Texto secundario | `sutil`, `aviso`, `subtitulo` |
| Banner informativo de una sección | `banner` |
| Tabla | `tabla-scroll` > `table`; filas `seleccionada`, `fila-error`, `fila-retirada` |
| Estado de un registro | `estado <VALOR_DEL_ENUM>` |
| Nivel de stock | `semaforo VERDE`, `AMBAR`, `ROJO`, `SIN_CONFIGURAR` |
| Modal | `fondo-modal` > `modal` (`amplio` para tablas) |
| Búsqueda y filtros | `busqueda`, `filtros` |
| Ficha de solo lectura | `dl.ficha` |
| Pestañas dentro de una pantalla | `pestanas-internas` |
| Impresión | `documento-imprimible`, `no-imprimir` |

Componentes React reutilizables en `frontend/src/componentes/`: `PanelFirma` (firma del cliente) y `AsociarCliente` (cliente de una venta).

## Reglas de uso

- Colores por variable; no escribas el hex en una clase nueva.
- Sin estilos en línea (`style={{}}`); hoy no hay ninguno.
- Un solo botón principal por grupo; cancelar y acciones menores son `secundario`.
- El orden en `acciones` es: cancelar y luego confirmar.
- Mientras se guarda, deshabilita los botones y cambia el texto (`Guardando…`).
- Los mensajes se muestran con su texto literal, sin el código `MSG-*`; comprueba en pantalla que cada mensaje sí aparezca.
- El color nunca es la única señal: toda pastilla lleva texto.
- Agrega estilos al final de `estilos.css`, con un comentario de una línea que cite la ILA o el módulo.

## Pantalla nueva: esqueleto

```tsx
<section>
  <div className="encabezado">
    <h2>Proveedores</h2>
    <button onClick={abrirRegistro}>Registrar proveedor</button>
  </div>
  {exito && <p className="mensaje exito">{exito}</p>}
  <div className="tarjeta">
    <div className="tabla-scroll">
      <table>{/* filas */}</table>
    </div>
  </div>
</section>
```

## Brechas conocidas

No bloquean la entrega; corrígelas solo si tocas esa parte.

- `textarea` no tiene el contorno de foco que sí tienen `input` y `select`.
- Los modales no cierran con `Escape` ni retienen el foco.
- Los tonos ámbar, azul, violeta y gris están repetidos como hex.
- Varias pantallas anteriores a MOD-06 todavía muestran el código `MSG-*`.
