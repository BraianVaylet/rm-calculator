# Plan 016 — Código de acceso y alias editable

> Implementa [`spec.md`](spec.md) con los contratos de [`tech.md`](tech.md). Tareas `DOM-17`, `DATA-18`, `DATA-19`, `FE-35`, `FE-36`, `FE-37` y `SEC-5` en `docs/ACTION_PLAN.md`, bloque L.

## Punto de partida

- `users/{uid}` no admite modificaciones. El catálogo lo lee toda cuenta con sesión.
- El 2026-12-22 el diseño se probó en el emulador con una copia descartable de las reglas: funciona sin Cloud Functions.
- La sesión ya entra con una copia local y corrige por detrás (MEJ-A7).
- «Atletas» lee perfiles y ejercicios una vez por día (ATL-A7).

## Decisiones

1. **Dos PR.** A: `DOM-17`, `DATA-18` y `DATA-19`: reglas y datos, sin cambios visibles. B: `FE-35`, `FE-36`, `FE-37` y `SEC-5`. **No se despliega A sin B:** con el código publicado, una app sin la pantalla pierde el catálogo. Mientras nadie publique, A sola no cambia nada.

2. **La pantalla del código se dibuja en el lugar de la ruta pedida,** no en una dirección propia. Así se conserva el destino sin recordarlo, y nadie llega a ella por el historial del navegador.

3. **Los dos puntos a confirmar de `DEC-6`** quedan con la opción propuesta: el comentario lo ven los atletas, y el código se pide al abrir la app sin interrumpir a quien la usa.

4. **«Ver quién lo cargó» es un pedido aparte** y no parte de la pantalla: dispara la lectura del día, que es la más cara de la app, y para copiar el código no hace falta. El número sí se consulta al abrir: es una consulta de conteo, una lectura cada mil cuentas.

5. **La lectura del día guarda contra qué versión se hizo.** Si el profe publica después, las listas dirían que todos tienen el código. Las estadísticas de ese día quedan como estaban hasta el día siguiente.

6. **`ACCESS_REQUIRED` vuelve a revisar el acceso** en lugar de dejar un error en pantalla: ocurre solo sin nada guardado que mostrar, así que no interrumpe a nadie.

7. **«Eliminar cuenta» se comparte** entre «Tu cuenta» y la pantalla del código: el mismo enlace y los mismos diálogos.

## Dependencias (Art. III)

Ninguna nueva. El código se genera con `crypto.getRandomValues`.

## Verificación constitucional

- **I y VI:** pantallas a 320 y 360 px, claro y oscuro.
- **IV.1, IV.2 y IV.7:** enmienda v4, el catálogo lo lee una cuenta autenticada **y habilitada**. Cada regla nueva con su caso permitido y denegado.
- **IV.3:** límites en `limits.ts`, comparados con las reglas en los tests.
- **V:** sin Cloud Functions; los campos nuevos son opcionales, sin migración.
- **VIII:** TDD, salvo los estilos.

## Criterio → test

| Criterio | Test |
| --- | --- |
| ACC-A1, A8 | `tests/rules/catalog.test.ts`, `tests/rules/access.test.ts`, `tests/integration/accessRepository.test.ts`, `tests/integration/catalogSource.test.ts` |
| ACC-A2, A6 | `src/domain/access.test.ts`, `src/app/session.test.tsx`, `src/app/router.test.tsx` |
| ACC-A3, A4 | `src/pages/AccessCode.test.tsx`, `tests/integration/accessRepository.test.ts` |
| ACC-A5, A7 | `tests/rules/users.test.ts`, `tests/rules/access.test.ts`, `tests/integration/accessRepository.test.ts` |
| ACC-A9 a A12 | `src/domain/access.test.ts`, `src/pages/AccessAdmin.test.tsx` |
| ACC-A13 | `src/domain/athletes.test.ts`, `tests/integration/athletesRepository.test.ts` |
| ACC-A14 | `src/domain/share.test.ts`, `src/ui/ShareApp.test.tsx`, `e2e/share.spec.ts` |
| ACC-A16 | `src/domain/share.test.ts`, `src/pages/AccessAdmin.test.tsx`, `e2e/access.spec.ts` |
| ACC-A15 | `tests/rules/users.test.ts`, `tests/integration/accountRepository.test.ts`, `src/pages/Account.test.tsx` |
