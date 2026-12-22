# Tareas 016 — Código de acceso y alias editable

Pares test → implementación. El detalle de cada tarea está en `docs/ACTION_PLAN.md`, bloque L.

## PR A — Reglas y datos

1. `DOM-17` · test: tablas de estado, código generado y normalizado, esquema → `access.ts`, `limits.ts`, `schemas.ts`.
2. `DATA-18` · test: permitido y denegado de R3, R7, R8 y R9 → `firestore.rules`.
3. `DATA-19` · test: integración de cada método, sin red, y catálogo negado → `ports.ts`, `accessRepository.ts`, `accountRepository.ts`, `catalogSource.ts`, `errors.ts`, `memoryRepositories.ts`.

## PR B — Pantallas

4. `FE-35` · test: guarda, pantalla, sin señal, otro día, destino → `useAccess.ts`, `guards.tsx`, `router.tsx`, `localSnapshot.ts`, `AccessCode.tsx`, `accountShared.tsx`.
5. `FE-36` · test: pantalla del profe, publicar, listas, estadísticas y compartir → `usePublishedAccess.ts`, `AccessAdmin.tsx`, `Account.tsx`, `router.tsx`, `ShareApp.tsx`, `athletes.ts`, `athletesRepository.ts`.
6. `FE-37` · test: editar el alias, sin señal, límites → `Account.tsx`, `session.tsx`.
7. `SEC-5` · `/security-review` y `aikido:scan` de la rama.

## PR C — Enviar el código

8. `FE-46` · test: mensajes con y sin comentario, link desde `/cuenta/codigo` y desde «Compartir la app» → `share.ts`, `WhatsAppLink.tsx`, `AccessAdmin.tsx`, `ShareApp.tsx`.
