# ODD: Organización del equipo, documentación y snapshot del Drive

Objetivo: dejar el repo listo para que 3 integrantes trabajen en paralelo (ramas propias) con documentación ligera, skills por tecnología y los requisitos del Drive versionados localmente, antes de la entrega del 2026-12-10.
Rama: `chore/organizacion-equipo` · Entrega: `ask-on-risk` · Runner: `vitest` (backend), structural readback para docs.

## Specs

- **S1 — Snapshot del Drive.** "seria bueno traer la informacion importante del drive en ves de estar consultando con el MCP ya que esto consumira la sesion y no queremos hacer consultas periodicas con el MCP". Fuente: carpeta Drive `Elicitación de Requisitos (Educciones, Ilaciones y Especificaciones)` (id `1tbf-xU_VtFs2t7nqCFtEDodxbUv6ber2`): subcarpetas `Trabajo de Educción`, `Trabajo de Ilación`, `Trabajo de Especificaciones` y `Trazabilidad.docx`. Destino: `Docs/requisitos/` en Markdown (EDU/ILA/ESP + matriz de trazabilidad), con fecha de extracción. Aceptación: cualquier agente responde "¿qué falta implementar?" sin llamar al MCP.
- **S2 — Reparto en 3 integrantes.** "lo que tenemos que hacer es de una alguna forma repartirnos entre 3 integrantes, el yo y mi compañero pero en si solo mandalo como integrante 1, 2, 3 (Para esto necesito que pongas un ACUERDOS.md cada uno trabajara desde ahora en su rama)". "Ya lo repartarimos a más despues". Aceptación: `ACUERDOS.md` con Integrante 1/2/3 (sin nombres), una rama por integrante, reparto por módulo/EDU pendiente según S1, reglas de merge a `main`.
- **S3 — Carpeta Docs.** "solo quiero organizarlo con una carpeta Docs". "tampoco quiero sobre saturar con una documentacion muy grande". Aceptación: `Docs/` con índice corto; el README actual se recorta y enlaza a `Docs/`.
- **S4 — AGENTS.md.** "AGENTS.md aca poner buenas practicas respecto a las tecnologias que estamos haceindo una visualizacion de carpetas mediante un grafico, un mapa que se muestre en una tabla para que se pueda buscar algo más facilmente, No hacer uso de comentarios de 2 lineas solo de una linea y que sean objetivas, etc..." Aceptación: buenas prácticas por tecnología (React, Express, TypeORM, PostgreSQL, Vitest), diagrama de carpetas (Mermaid), tabla-mapa "dónde está X", regla de comentarios de una línea objetivos.
- **S5 — CLAUDE.md.** "despues necesito CLAUDE.md que lo referencie a AGENTES.md". Aceptación: `CLAUDE.md` mínimo que importa `AGENTS.md` (supuesto: el nombre real es `AGENTS.md`, "AGENTES.md" se toma como errata).
- **S6 — DESIGN_SYSTEM.md.** "DESIGN_SYSTEM.md para el diseño". Aceptación: tokens (color, tipografía, espaciado) extraídos de `frontend/src/estilos.css`, componentes base y reglas de uso.
- **S7 — ADR.** "Tambien podemos poner ADR." Aceptación: `Docs/adr/` con plantilla y ADRs de decisiones ya tomadas (N-Capas + Clean, UoW/transacciones, SUNAT simulada + outbox) y de las nuevas (S9).
- **S8 — Skills por tecnología en main.** "En el main quiero agregar skills de beunas practica de React asi como tambien para cada una de las tecnologias que usamos". Aceptación: `.claude/skills/<tec>/SKILL.md` (React, Express, TypeORM/PostgreSQL, Vitest, y las que adopte S9) + `.atl/skill-registry.md` actualizado. Nota: `.gitignore` excluye `.claude/`; hay que permitir `.claude/skills/`.
- **S9 — Zod, Zustand, TanStack Query.** "No se si se pueda tambien veo que no usa zod, zustandm, TanStackQuery." Decidido (L4): adopción incremental solo en código nuevo/tocado; Zod en validación de entrada del backend y formularios, TanStack Query para el estado de servidor del frontend, Zustand solo para sesión/UI global. Sin reescritura masiva antes del 10/12. Se registra en un ADR.
- **S10 — Puerto de la BD local.** "para iniciar la DB yo tengo el puerto 5432 ocupado seria bueno cambiarlo solo para mi". Aceptación: `docker-compose.yml` usa `${SIGER_DB_PORT:-5432}:5432`; cada uno define su puerto en `.env` raíz (ignorado por git); el backend lee el mismo puerto desde su `.env`. Los demás no cambian nada.
- **S11 — Engram.** "los entregables por ahora son ODD y actualizar engram para realizar estas tareas." Aceptación: este documento + mirror Engram `odd/organizacion-equipo-y-docs/tasks`.

## Tasks

| ID | S# | Ruta | Estado | Commit |
|---|---|---|---|---|
| T0 | S11 | inline | hecho | (este commit) |
| T1 | S1 | delegado (explorer read-only sobre Drive: muchas lecturas, comprime contexto) | pendiente | — |
| T2 | S10 | inline | hecho (`docker compose config` publica 5432 por defecto y 5433 con `SIGER_DB_PORT=5433`) | ver L5 |
| T3 | S3, S4, S5 | inline | pendiente | — |
| T4 | S6 | inline | pendiente | — |
| T5 | S7, S9 | inline | pendiente | — |
| T6 | S8 | inline | pendiente | — |
| T7 | S2 | inline (depende de T1 para repartir pendientes) | pendiente | — |
| T8 | S9 | inline: piloto en código nuevo/tocado, no reescritura | pendiente | — |

Orden sugerido: T2 → T1 → T3 → T4 → T6 → T5 → T7 → T8. Forecast: ~1.5k líneas de docs (pasivo), <30 líneas de config.

## Log

- **L1 (2026-11-29, pedido original, verbatim):** "Necesito que puedas comprender este proyecto para eso tambien tienes que conectarte con el MCP de Drive actualmente tengo una carpeta que tengo que se "Elicitación de Requisitos (Educciones, Ilaciones y Especificaciones)" Mi compañero ya avanzo unos pero lo que tenemos que hacer es de una alguna forma repartirnos entre 3 integrantes, el yo y mi compañero pero en si solo mandalo como integrante 1, 2, 3 (Para esto necesito que pongas un ACUERDOS.md cada uno trabajara desde ahora en su rama). Ya lo repartarimos a más despues solo quiero organizarlo con una carpeta Docs, AGENTS.md aca poner buenas practicas respecto a las tecnologias que estamos haceindo una visualizacion de carpetas mediante un grafico, un mapa que se muestre en una tabla para que se pueda buscar algo más facilmente, No hacer uso de comentarios de 2 lineas solo de una linea y que sean objetivas, etc... , despues necesito CLAUDE.md que lo referencie a AGENTES.md. DESIGN_SYSTEM.md para el diseño, Tambien podemos poner ADR. Ya eso noma o si ves que falta algo agregalo respecto a la documentacion tampoco quiero sobre saturar con una documentacion muy grande. En el main quiero agregar skills de beunas practica de React asi como tambien para cada una de las tecnologias que usamos . No se si se pueda tambien veo que no usa zod, zustandm, TanStackQuery. esto sera un ODD grande asi que realizalo quiero que sepas que tambien puedes usar subagentes si te parece y en otros casos puedes hacerlo inline. Tambien no se si sea bueno pero seria bueno traer la informacion importante del drive en ves de estar consultando con el MCP ya que esto consumira la sesion y no queremos hacer consultas periodicas con el MCP. No se si tengas preguntas o obseravciones o mejoras puedes hacermelas con tal que podamos desarrollar este Sistema. Tambien ten encuenta que tenemos hasta el 10 de diciembre para presentarlo de forma completa asi que stamos contra la hora. Ahh esto ya es algo mio pero para iniciar la DB yo tengo el puerto 5432 ocupado seria bueno cambiarlo solo para mi." + ", los entregables por ahora son ODD y actualizar engram para realizar estas tareas."
- **L2 (evidencia de exploración):** Stack actual: backend Express 4 + TypeORM 0.3 + pg + JWT + Vitest (N-Capas + Clean: `comunicacion/aplicacion/dominio/acceso_datos/integraciones`); frontend React 18 + Vite 6 + Axios, sin router, sin Zod/Zustand/TanStack Query; PostgreSQL 15 en Docker con `db/init/001..014`. Avance en README §"Avance por caso de uso": MOD-01, 02, 03 (parcial: faltan alertas CU-INV-07/09/10), 04, 05, 08 (boleta). Drive: carpeta id `1tbf-xU_VtFs2t7nqCFtEDodxbUv6ber2`, EDU-0001..EDU-0021 en subcarpetas.
- **L3 (próximo paso):** decisión del usuario sobre S9; luego T2 y T1.
- **L4 (2026-11-29, usuario, verbatim):** "dale, adoptalas de a poco y arrancá con T2."
- **L5 (T2):** `docker-compose.yml` publica `${SIGER_DB_PORT:-5432}:5432`; el backend ya leía `DB_PORT` en `backend/src/config.ts`. README explica el `.env` raíz (ya ignorado por `.env` en `.gitignore`). Risk: none (sin variable el comportamiento es idéntico). Próximo: T1 snapshot del Drive.
