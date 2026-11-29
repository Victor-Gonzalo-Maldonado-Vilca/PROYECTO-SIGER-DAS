---
name: zod
description: "Trigger: Zod, esquema, validación de entrada, req.body, formulario. Adopción gradual de Zod 4 en SIGER."
license: Apache-2.0
metadata:
  author: "Dev. Siger"
  version: "1.0"
---

## Activation Contract

Al validar entradas en código nuevo o que ya estás modificando.

## Hard Rules

- No reescribas validaciones existentes solo para migrarlas.
- Zod valida forma y tipos; las reglas de negocio siguen en `dominio/`.
- `dominio/` y `aplicacion/` no importan Zod.
- Usa `safeParse` y convierte el primer error en `ErrorDominio` con el MSG del requisito.
- Deriva tipos con `z.infer`; no los declares dos veces.

## Decision Gates

| Entrada | Ubicación del esquema |
| --- | --- |
| `req.body`, `req.query` | `backend/src/comunicacion/http/esquemas/` |
| Formulario | Junto a la pantalla que lo usa |

## Execution Steps

1. Si `zod` no está en `package.json`, instálalo en el paquete que lo usa y avisa al equipo.
2. Define el esquema y valida antes de llamar al caso de uso.
3. Prueba una entrada inválida y comprueba `codigo` y `campo`.

## Output Contract

Esquemas creados y MSG asociados.

## References

- `backend/src/dominio/compartido/errores.ts`
