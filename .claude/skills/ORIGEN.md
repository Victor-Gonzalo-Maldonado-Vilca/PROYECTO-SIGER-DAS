# Skills de terceros

Instaladas solo en este proyecto. Antes de actualizarlas, revisar el contenido nuevo.

| Skill | Fuente | Commit | Licencia | Cambios locales |
|---|---|---|---|---|
| `shadcn` | github.com/shadcn-ui/ui (`skills/shadcn`) | `28ec0d7` | MIT | Sin `allowed-tools` ni ejecución automática al cargar; reglas SIGER al inicio de `SKILL.md`; sin `agents/`, `evals/` ni imágenes |
| `better-ui` | github.com/jakubkrehel/skills (`skills/better-ui`) | `672ae44` | MIT | Sin `agents/` |
| `emil-design-eng` | github.com/emilkowalski/skills (`skills/emil-design-eng`) | `f2a50de` | MIT | Ninguno |
| `impeccable` | github.com/pbakaus/impeccable (`.claude/skills/impeccable`) | `fd00b34` | Apache-2.0 | Sin `scripts/` (descargaban un binario), hooks ni agentes; reglas SIGER al inicio de `SKILL.md`; sin el pedido de inicio de sesión en `reference/init.md` |
| `animate`, `animation-performance`, `animation-vocabulary`, `ask-emil`, `ask-sonner`, `break-ui`, `choreograph`, `find-animation-opportunities`, `fix-layout-shift`, `gestures`, `improve-animations`, `learn-taste`, `pick-ui-library`, `prototype`, `remove-animations`, `review-animations` | github.com/emilkowalski/skills (`skills/`) | `f2a50de` | MIT | Solo archivos `.md`; `fix-layout-shift` sin `scripts/shifts.cjs` (requería Playwright) ni el archivo vacío `Untitled`, con nota SIGER al inicio |
| `better-accessibility`, `better-colors`, `better-interface`, `better-layout`, `better-motion`, `better-typography`, `better-writing`, `break`, `build-design`, `explain-interface`, `interface-review`, `state-machine`, `variant`, `viewport-audit` | github.com/jakubkrehel/skills (`skills/`) | `185cb53` | MIT | Solo archivos `.md`; sin `agents/`; `viewport-audit` sin `measure.js` ni `sweep.mjs`, con nota SIGER al inicio |

No se instalaron, por no aplicar a una web React: `animate-expo`, `apple-design`, `mobile-native` y `write-swift` (Emil Kowalski); `afk` y `upskill` (Jakub Krehel), que automatizan sesiones y hooks.

Se copiaron a mano desde un clon del repositorio, sin ejecutar `npx skills add`, para revisar cada archivo antes de versionarlo.
