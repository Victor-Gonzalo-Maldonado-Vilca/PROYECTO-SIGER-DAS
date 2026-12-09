# AGENTS.md — Guía para escribir código en SIGER

Reglas para personas y agentes de IA. Contexto del proyecto: [README](README.md) · [Docs](Docs/README.md). Antes de tocar la interfaz: [DESIGN.md](DESIGN.md).

## Reglas generales

- **Comentarios de una sola línea**, objetivos: explican el porqué o citan el código del catálogo. Sin bloques de varias líneas.
- La regla de comentarios aplica a código nuevo o modificado; no se reescribe lo existente solo por eso.
- Nombres de dominio en español, como en el catálogo y el código actual.
- Los mensajes (`MSG-*`) se copian literalmente del requisito en [Docs/requisitos](Docs/requisitos/README.md).
- TypeScript en modo `strict`; evita `any`.
- Gestor de paquetes: **pnpm**, nunca `npm` ni `yarn`. Solo se versiona `pnpm-lock.yaml`.
- No agregues una dependencia sin acordarlo con el equipo.

## Mapa de carpetas

```mermaid
graph TD
  R[PROYECTO-SIGER-DAS] --> F[frontend/src]
  R --> B[backend/src]
  R --> D[db/init]
  R --> Doc[Docs]
  F --> FP[paginas]
  F --> FC[componentes]
  F --> FA[api]
  F --> FE[estado]
  B --> COM[comunicacion]
  B --> APP[aplicacion]
  B --> DOM[dominio]
  B --> DAT[acceso_datos]
  B --> INT[integraciones]
  COM --> APP
  COM --> DOM
  COM --> INT
  APP --> DOM
  DAT --> APP
  DAT --> DOM
  INT --> APP
  INT --> DOM
  DAT --> D
```

Las flechas entre capas del backend son dependencias: `dominio/` no importa a nadie y `aplicacion/` solo importa de `dominio/`. Las implementaciones concretas se conectan en `main.ts`.

## ¿Dónde está…?

| Busco | Ruta |
|---|---|
| Composición e inyección de dependencias | `backend/src/main.ts` |
| Variables de entorno | `backend/src/config.ts`, `backend/.env.example` |
| Rutas de la API | `backend/src/comunicacion/http/rutas.ts` |
| Esquemas Zod de entrada | `backend/src/comunicacion/http/esquemas/` |
| Autenticación, RBAC y errores HTTP | `backend/src/comunicacion/http/middlewares.ts` |
| Casos de uso | `backend/src/aplicacion/<modulo>/` |
| Contrato transaccional | `backend/src/aplicacion/puertos/UnidadDeTrabajo.ts` |
| Entidades, reglas e interfaces de repositorio | `backend/src/dominio/<modulo>/` |
| Errores del dominio | `backend/src/dominio/compartido/errores.ts` |
| Roles y módulos | `backend/src/dominio/seguridad/permisos.ts` |
| Esquemas de TypeORM | `backend/src/acceso_datos/esquemas.ts` |
| Repositorios y consultas SQL | `backend/src/acceso_datos/repositorios/` |
| SUNAT simulada y job de reintentos | `backend/src/integraciones/` |
| Tablas y datos iniciales | `db/init/*.sql` |
| Pantallas y menú | `frontend/src/paginas/`, `frontend/src/App.tsx` |
| Componentes reutilizables | `frontend/src/componentes/` |
| Estado global (Zustand) | `frontend/src/estado/` |
| Cliente HTTP y sesión | `frontend/src/api/cliente.ts` |
| Tipos del frontend | `frontend/src/tipos.ts` |
| Estilos y tokens | `frontend/src/index.css`, `DESIGN.md` |
| Requisitos y pendientes | `Docs/requisitos/`, `Docs/requisitos/estado.md` |
| Hecho y pendiente de MOD-06 y MOD-09 (leer antes de tocarlos) | `Docs/integrante-1.md`, `Docs/I1-pendiente-I3.md` |

## Buenas prácticas por tecnología

### React 18 (frontend)

- Componentes funcionales; una pantalla por archivo en `paginas/`, lo compartido en `componentes/`.
- Registra cada pantalla en `PANTALLAS` (`App.tsx`) con su módulo y, si aplica, su rol.
- Todas las llamadas pasan por `api` y los errores se leen con `leerErrorApi`.
- Muestra estados de carga, vacío y error; deshabilita el botón mientras se guarda.
- Deriva valores en el render; usa `useEffect` solo para sincronizar con algo externo.
- Ocultar un botón no es seguridad: el backend siempre valida el permiso.

### Express 4 (comunicación)

- La ruta solo traduce HTTP a un caso de uso; sin reglas de negocio.
- Envuelve cada manejador asíncrono con `async(...)` y protege la ruta con `requiereModulo`.
- Lanza errores del dominio; `manejarErrores` decide el código HTTP.
- No expongas detalles técnicos en las respuestas.

### Casos de uso y dominio

- Una clase por operación, con `ejecutar(entrada, usuario)` y `autorizar` como primer paso.
- Las reglas y validaciones viven en `dominio/`, sin Express ni TypeORM.
- Toda escritura va dentro de `uow.ejecutar`; la auditoría, en la misma transacción.

### TypeORM 0.3 y PostgreSQL 15

- `synchronize` se queda en `false`: el esquema lo define `db/init/*.sql`.
- Cada cambio de esquema es un script nuevo y numerado; no se editan los anteriores.
- SQL siempre parametrizado (`$1`, `$2`); nunca se concatenan valores.
- Concurrencia: `SELECT ... FOR UPDATE` para recursos disputados y columna `version` para ediciones.
- Las restricciones (`UNIQUE`, `CHECK`, claves foráneas) son la última defensa.
- Registra los repositorios nuevos en `UnidadDeTrabajoTypeORM`.

### Vitest

- Pruebas unitarias `*.test.ts` junto al código, con una unidad de trabajo falsa.
- Pruebas con base de datos `*.integracion.test.ts`; detén `pnpm dev` antes de correrlas.
- Prueba el camino feliz, cada `MSG-*` de la regla y que un error no deje cambios.
- Si existe una prueba posible, escríbela y vela fallar antes de implementar.
- Frontend: `*.test.tsx` junto al componente, con `jsdom`, Testing Library y `api` simulada.

### Zod, TanStack Query y Zustand (adopción gradual)

Ya están instalados. Se usan solo en código nuevo o tocado, sin reescritura masiva antes del 10/12.

Ejemplos: `comunicacion/http/esquemas/conformidades.ts`, `paginas/Conformidades.tsx` y `estado/sesion.ts`.

| Librería | Uso permitido |
|---|---|
| Zod | Validación de entrada del backend y de formularios |
| TanStack Query | Estado del servidor en el frontend |
| Zustand | Solo sesión y estado global de interfaz |

## Skills del proyecto

Carga la que corresponda antes de escribir.

| Si vas a tocar… | Skill |
|---|---|
| Pantallas y componentes | [react](.claude/skills/react/SKILL.md) |
| Rutas y middlewares | [express](.claude/skills/express/SKILL.md) |
| Repositorios, SQL y `db/init` | [typeorm-postgres](.claude/skills/typeorm-postgres/SKILL.md) |
| Pruebas | [vitest](.claude/skills/vitest/SKILL.md) |
| Validación de entrada | [zod](.claude/skills/zod/SKILL.md) |
| Datos del servidor en el frontend | [tanstack-query](.claude/skills/tanstack-query/SKILL.md) |
| Estado global | [zustand](.claude/skills/zustand/SKILL.md) |
| Componentes shadcn/ui y tokens | [shadcn](.claude/skills/shadcn/SKILL.md) |
| Diseño, rediseño o auditoría de la interfaz | [impeccable](.claude/skills/impeccable/SKILL.md), [better-interface](.claude/skills/better-interface/SKILL.md) |
| Acabado visual (radios, sombras, íconos) | [better-ui](.claude/skills/better-ui/SKILL.md), [emil-design-eng](.claude/skills/emil-design-eng/SKILL.md) |
| Color, tipografía, layout y textos | [better-colors](.claude/skills/better-colors/SKILL.md), [better-typography](.claude/skills/better-typography/SKILL.md), [better-layout](.claude/skills/better-layout/SKILL.md), [better-writing](.claude/skills/better-writing/SKILL.md) |
| Accesibilidad | [better-accessibility](.claude/skills/better-accessibility/SKILL.md) |
| Animaciones | [animate](.claude/skills/animate/SKILL.md), [better-motion](.claude/skills/better-motion/SKILL.md), [choreograph](.claude/skills/choreograph/SKILL.md), [animation-performance](.claude/skills/animation-performance/SKILL.md) |
| Toasts con Sonner | [ask-sonner](.claude/skills/ask-sonner/SKILL.md) |
| Casos extremos y saltos de diseño | [break-ui](.claude/skills/break-ui/SKILL.md), [fix-layout-shift](.claude/skills/fix-layout-shift/SKILL.md) |

El origen y los cambios locales de las skills de terceros están en [.claude/skills/ORIGEN.md](.claude/skills/ORIGEN.md).

## Agregar un caso de uso

1. **Dominio:** entidad, reglas e interfaz del repositorio en `dominio/<modulo>/`.
2. **Aplicación:** caso de uso en `aplicacion/<modulo>/`.
3. **Acceso a datos:** `EntitySchema` en `esquemas.ts`, repositorio y registro en la Unidad de Trabajo.
4. **Persistencia:** script nuevo `db/init/0XX_*.sql`.
5. **Comunicación:** ruta en `rutas.ts` con `requiereModulo(...)`.
6. **Composición:** conexión en `main.ts`.
7. **Pruebas:** `*.test.ts` junto al caso de uso.
8. **Documentación:** actualiza [Docs/avance.md](Docs/avance.md) y [Docs/requisitos/estado.md](Docs/requisitos/estado.md).

## Antes de entregar

El CI repite estas comprobaciones, más las pruebas de integración, en cada Pull Request a `main`.

```bash
cd backend && pnpm test && pnpm typecheck
cd frontend && pnpm test && pnpm build
```

## Git

- Cada integrante trabaja en su rama (ver [ACUERDOS.md](ACUERDOS.md)); commits pequeños con formato convencional y el código del catálogo: `feat(MOD-04): ILA-0012 registrar venta de moto`.
- Integra a `main` mediante Pull Request; `main` siempre compila y pasa `pnpm test`.
