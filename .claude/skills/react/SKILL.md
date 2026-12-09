---
name: react
description: "Trigger: React, pantalla, componente, formulario, frontend/src/*.tsx. Patrones de interfaz de SIGER."
license: Apache-2.0
metadata:
  author: "Dev. Siger"
  version: "1.0"
---

## Activation Contract

Al crear o modificar archivos en `frontend/src/`.

## Hard Rules

- Pantallas en `paginas/` (export default); lo reutilizado en `componentes/`.
- Toda petición usa `api` de `api/cliente.ts`; todo error pasa por `leerErrorApi`.
- Tipos de la API en `tipos.ts`; sin `any`.
- Componentes de `componentes/` y tokens de `DESIGN.md` (Tailwind); sin `style={{}}`.
- Un error con `campo` se muestra en su `Campo` con `aria-invalid`.
- Mientras se guarda, deshabilita los botones y cambia el texto.
- Al editar, envía la `version` leída (bloqueo optimista).

## Decision Gates

| Situación | Acción |
| --- | --- |
| Pantalla nueva | Registrarla en `PANTALLAS` (`App.tsx`) con `modulo` y `rol` si aplica |
| Valor calculable desde estado o props | Calcularlo en el render, no con `useEffect` |
| Pantalla supera ~300 líneas | Extraer formulario, tabla o modal a `componentes/` |
| Dato del servidor en código nuevo | Skill `tanstack-query` |

## Execution Steps

1. Revisa la ilación en `Docs/requisitos/` y anota controles (INT, BTN) y mensajes (MSG).
2. Implementa estados de carga, vacío, error y éxito.
3. Ejecuta `pnpm test` y `pnpm build` en `frontend/`.

## Output Contract

Pantallas tocadas, MSG cubiertos y resultado del build.
