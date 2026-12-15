# 8. Decisiones (estilo ADR)

[← Volver al índice](./README.md)

Estado: **Propuesta** en todas, hasta que el dueño las acepte. Formato: contexto → decisión → alternativas → consecuencias.

## ADR-01 · La gamificación se calcula en la API, al escribir, sobre un ledger de XP

- **Contexto:** hoy no hay backend (la API borró sus tablas en `20260119000139_remove_gamification_models`); el web muestra ceros y el mobile calcula en el cliente con reglas fáciles de falsificar (`src/features/gamification/model.ts`).
- **Decisión:** módulo `src/services/gamification/` en la API. `recordInTx(tx, event)` corre dentro de la misma `prisma.$transaction` que la transacción financiera, escribe un `XpEvent` con clave única y actualiza `UserProgress`. Lo que depende del calendario (cierre de mes, retos) se evalúa de forma lazy al leer.
- **Alternativas:** (a) calcular al leer desde `Transaction`: sin historial ni "momento" de desbloqueo y cada vez más caro; (b) en el cliente: tres verdades distintas y falsificable; (c) outbox + worker: correcto a gran escala, pero hoy hay 1 réplica, sin cola ni worker, y la recompensa no sería inmediata.
- **Consecuencias:** +3–5 queries por escritura de transacción (aceptable a este volumen); tests de integración con Postgres real; el ledger permite auditar y recalcular si cambian las reglas.

## ADR-02 · Catálogo de logros y retos en código, no en BD

- **Decisión:** `catalog.ts` con `code` estable, predicado, rareza y XP; la BD guarda solo desbloqueos y progreso. Los textos viven en los clientes por `code` (i18n).
- **Alternativas:** tablas `Achievement`/`Badge` con criterios genéricos (`criteriaType`, `criteriaValue`), como el esquema borrado: piden un intérprete de criterios y un panel de admin que no existe.
- **Consecuencias:** un logro nuevo = PR + deploy (aceptable con un solo equipo); los predicados se testean como funciones puras.

## ADR-03 · La racha cuenta días de actividad (hora local), no fechas de transacción

- **Decisión:** `lastActiveDay` = día en `America/Cancun` en que la persona registró o importó. Las importaciones cuentan como actividad del día en que se hacen.
- **Alternativa:** días con `transaction.date` (el mobile hoy): una importación retroactiva fabrica rachas.
- **Consecuencias:** la racha mide el hábito real. Si algún día hay usuarios en otras zonas horarias, hará falta `User.timezone` (hoy todo el sistema asume `America/Cancun`).

## ADR-04 · La recompensa viaja en la respuesta de la mutación

- **Decisión:** clave opcional `rewards` en el sobre de `POST/PUT/DELETE /transactions` y de las importaciones; `data` no cambia. Respaldo: `achievements.unseen` en `GET /gamification/me` + `POST …/seen`.
- **Alternativas:** volver a pedir `/gamification/me` y comparar (doble petición, condición de carrera); WebSocket/SSE (infraestructura nueva para un evento que siempre sigue a una petición del mismo cliente); push notifications (útiles después para "racha en riesgo", no para la celebración inmediata).
- **Consecuencias:** compatible hacia atrás; los clientes generados necesitan el tipo `rewards` en el schema del sobre.

## ADR-05 · Sesiones por dispositivo en lugar de sesión única

- **Contexto:** `auth.service.ts` bloquea un segundo login (`SESSION_ALREADY_ACTIVE`) o revoca el anterior (440). Con mobile, usar web y teléfono a la vez es imposible; el login del MCP choca igual.
- **Decisión:** tabla `Session`; el `sid` del JWT apunta a una fila; revocar = `revokedAt`. Después, refresh token rotativo y access token corto.
- **Alternativas:** (a) mantener la sesión única: mobile inusable junto al web; (b) que mobile use tokens `fpat_`: mezcla credenciales de automatización con las de una persona y saltaría la política de sesiones; (c) solo refresh tokens sin tabla: no resuelve la convivencia.
- **Consecuencias:** se pierde la garantía de "una sola sesión" (si era un requisito de seguridad deliberado, se sustituye por la lista de dispositivos y el cierre remoto); se puede eliminar `BlacklistedToken`.

## ADR-06 · El OpenAPI es el único contrato y los clientes lo generan

- **Decisión:** completar el spec (F2) y generar: web con Orval (ya), mobile con Orval (A8b), MCP con zod generado cuando convenga. CI de drift en cada cliente, como `api-contract.yml` del web.
- **Alternativas:** paquete npm de tipos compartidos (otra copia que publicar y versionar); tRPC/ts-rest (reescritura de la API y acopla a TypeScript); seguir copiando a mano (el estado actual del mobile y MCP).
- **Consecuencias:** cada cambio de API exige `@openapi` JSDoc correcto; la CI del web ya avisa del drift.

## ADR-07 · Design system: repo propio con tokens DTCG; componentes por plataforma

- **Decisión:** `fintools-lab/design-system` con `@fintools/tokens` (Style Dictionary → CSS, preset de Tailwind, objeto RN, tipos) y `@fintools/ui-contracts`; los componentes se implementan en cada app. pnpm en el repo nuevo (como el MCP).
- **Alternativas:** (a) monorepo web + mobile: comparte más, pero es una migración grande (Vite + Metro, React 18 vs 19, tres gestores de paquetes); (b) componentes universales con react-native-web o Tamagui: el web ya está en shadcn/Radix y Tailwind y habría que reescribirlo; (c) seguir copiando (`src/theme/colors.ts`): ya hay deriva potencial.
- **Consecuencias:** un paso de publicación más; los cambios de tokens llegan por versión. Se puede revisar si el número de componentes compartidos crece mucho.

## ADR-08 · Seguimos con un monolito modular

- **Decisión:** la gamificación es un módulo dentro de la API, con su propio servicio, repositorio y rutas, comunicado con el resto vía `recordInTx` (un puerto interno).
- **Alternativa:** microservicio de gamificación con eventos: duplica auth, deploy y BD para un sistema con 1 réplica y pocos usuarios, y rompe la atomicidad transacción + XP.
- **Consecuencias:** si algún día hace falta separarlo, el puerto `recordInTx` es la costura (se cambiaría por un outbox).

## ADR-09 · Gamificación nunca bloquea lo financiero

- **Decisión:** `recordInTx` corre en un savepoint; si falla se registra el error y `rewards: null`; flag `GAMIFICATION_ENABLED`.
- **Alternativa:** que un fallo haga rollback de todo: más simple, pero un bug en un logro impediría registrar gastos.

---

## Preguntas abiertas para el dueño

| # | Pregunta | Opciones / recomendación |
|---|---|---|
| P1 | ¿La sesión única fue una decisión de seguridad deliberada o se puede pasar a sesiones por dispositivo (ADR-05)? ¿Límite de dispositivos? | Recomendado: por dispositivo, máx. 5, con cierre remoto |
| P2 | ¿Los usuarios existentes empiezan en cero o se hace backfill del historial? | Recomendado: backfill de contadores y logros (no de XP por transacción ni de racha) |
| P3 | ¿Monedas (`coins`, que el web ya muestra) sí o no? Sin algo en qué gastarlas no aportan | Recomendado: quitarlas, o usarlas solo para "protector de racha" |
| P4 | ¿Las importaciones (capturas/Excel) cuentan para la racha y el XP? | Recomendado: sí para la racha (día de la importación), XP solo por lote |
| P5 | ¿Las metas de ahorro (hoy locales en mobile) pasan a la API como recurso `Goal`? | Recomendado: sí, después del motor (A13) |
| P6 | Design system: ¿repo separado o monorepo? ¿Paquetes privados (GitHub Packages) o públicos en npm como `@aglaya/*`? ¿Scope `@fintools`? | Recomendado: repo separado, GitHub Packages privado |
| P7 | ¿El MCP puede leer la gamificación (abrir `/gamification/*` a tokens)? | Recomendado: sí, solo lectura |
| P8 | Idioma de la UI: ¿español por defecto con i18n, o inglés? (el web tiene copy en inglés con `TODO(i18n)`) | Afecta a cómo se entregan los textos de logros |
| P9 | ¿La PR #1 de mobile se mergea ya con mocks, o espera a F4 + A4? | Recomendado: mergear ya (aislada), conectarla después |
| P10 | ¿Se mantiene `budgetId` obligatorio en `POST /transactions` o se deriva de la fecha como en la importación por capturas? | Recomendado: derivarlo si no viene (simplifica el registro rápido en mobile) |
