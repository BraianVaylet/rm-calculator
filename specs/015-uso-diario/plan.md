# Plan 015 — Uso diario

> Implementa [`spec.md`](spec.md). Tareas `UI-8`, `DATA-17`, `DOM-16`, `FE-31` a `FE-34` y `FE-39` a `FE-44` en `docs/ACTION_PLAN.md`, bloque K.

## Punto de partida

- La calculadora ya deriva todo de `calculate()`; cambia el orden y la jerarquía, no el cálculo.
- `users/{uid}.createdAt` y `catalog/{id}.createdAt` existen y se descartan al leer.
- La copia local (`localSnapshot`) guarda sesión, lista y detalle con la versión en la clave.
- La búsqueda vive en `Home` y se pierde al desmontarla.

## Decisiones

1. **Cuatro PR, cada uno publicable.** A: `UI-8` y `FE-31`. B: `DATA-17`, `DOM-16`, `FE-32` y `FE-33`. C: `FE-34` y `FE-39` a `FE-42`. D: `FE-43` y `FE-44`.

2. **Estado presionado con tokens existentes** (`raised`, `accent-strong`, `line-strong`) en `bundle.css` y, para lo que solo existe en la app, en `app.css`. `touch-action: manipulation` en los controles, no en el `body`: el gráfico necesita `pan-y`.

3. **`IconButton` pasa a `size-control-md`.** El ícono sigue en 20 px. Para que el último quede alineado con el borde de la columna, su contenedor lleva margen negativo de 12 px, que es el aire del propio botón.

4. **Chip:** se invierten los tokens de texto que ya existen, `num-lg` para el peso y `num` para el porcentaje. El orden en el DOM no cambia: el nombre accesible sigue siendo «85 % 85 kg». La unidad va más chica para que entren cinco cifras a 320 px.

5. **Dial de 168 px** (`--size-dial`): con los porcentajes arriba, el resultado se confirma de un vistazo y el dial deja de empujar el resto. La cifra pasa de 48 a 40 px.

6. **Lógica nueva en el dominio, pura** (`DOM-16`):

   ```ts
   // src/domain/exercises.ts
   export function isNew(item: NewCandidate, accountCreatedAt: number | null): boolean;
   export function splitByMark<T extends SortableItem>(items: readonly T[]): { marked: T[]; unmarked: T[] };

   // src/domain/entries.ts — `entries` ordenados como los da el repositorio
   export function entryValue(entry: EntryData, gimnastico: boolean): number | null;
   export function bestEntry(entries: readonly RmEntry[], gimnastico: boolean): RmEntry | null;
   export function changeFromPrevious(entries: readonly RmEntry[], id: string, gimnastico: boolean): number | null;
   ```

   `changeFromPrevious` compara con el registro anterior por fecha que tenga valor en el modo actual.

7. **Fechas de alta sin lecturas nuevas** (`DATA-17`): `Profile.createdAt`, `SessionUser.accountCreatedAt` y `ExerciseListItem.addedAt` (alta en el catálogo, `null` en los propios). Un `serverTimestamp` pendiente se lee como `null`: el profe que acaba de crear no ve «Nuevo», y es correcto. La clave de la copia pasa a `rmdq:v2:`; al leer la sesión se borran las `rmdq:v1:`.

8. **Aviso «Guardado»** (`SavedNotice`): región `role="status"` siempre montada, dentro de la barra fija y arriba del botón. El texto sale de `changeFromPrevious` sobre los registros que ya están en la copia local; se arma cuando la lista incluye el registro nuevo, sin esperar al servidor.

9. **Encabezado por pantalla** (`FE-40`): `AppLayout` deja de mostrar el encabezado y cada página monta el suyo. `AppHeader` queda para el inicio y `PageHeader` (`title`, `back: { to, label }`, `actions`) para el resto. Alternativa descartada: un contexto con título y acciones, que se llena en un efecto y parpadea.

10. **Búsqueda y posición** (`FE-39`): la búsqueda vive en un contexto en memoria (`HomeSearchProvider`) dentro de la sesión, así cerrar sesión la borra. `ScrollRestoration` con `getKey`: la ruta para `/`, la entrada del historial para el resto. La lista llega de la copia local en el primer render, que es lo que permite restaurar la posición.

11. **Destino tras cerrar sesión** (`FE-34`): `signOut` navega a `/login` sin `state` antes de cerrar. Si `RequireAuth` ganara la carrera, guardaría `/cuenta`; por eso el destino se limpia también al montar `Login` cuando el cierre fue pedido desde la app. _(implementado distinto, ver bitácora 2026-12-22: la sesión queda marcada `onPurpose` y el guard no guarda el destino)_

12. **QR generado una vez** (`FE-44`): `scripts/generate-qr.mjs` escribe `src/ui/appQr.ts` con el `path` del SVG y la dirección que codifica. Un test compara esa dirección con `BRAND.url`.

## Dependencias (Art. III)

- **`qrcode-generator`** (desarrollo, MIT, sin dependencias): corrige errores Reed-Solomon y elige la máscara, que a mano son unas 300 líneas fáciles de equivocar. No entra en el bundle. Alternativa descartada: un servicio web de QR, que recibiría la dirección.

## Verificación constitucional

- **Capas:** el dominio no importa datos; las fechas cruzan por los puertos.
- **Offline-first:** ninguna confirmación espera al servidor. Compartir no usa red.
- **Reglas:** no cambian. No hay campos ni consultas nuevas.
- **Design system:** los cambios van en `design-system/` y se sincronizan (`pnpm sync:ds`).
- **Táctil y temas:** `e2e/touch.spec.ts` mide a 320 y 360 px; cada pantalla se mira en claro y oscuro.

## Criterio → test

| Criterio | Test |
| --- | --- |
| USO-A1, A2 | `src/styles/styles.test.ts`, `e2e/touch.spec.ts` |
| USO-A3 | `e2e/touch.spec.ts` |
| USO-A4, A5 | `src/ui/PercentGrid.test.tsx`, `src/pages/ExerciseDetail.test.tsx`, `e2e/calculator.spec.ts` |
| USO-A6 a A9 | `src/domain/entries.test.ts`, `src/pages/ExerciseDetail.test.tsx`, `src/ui/HistoryRow.test.tsx`, `e2e/register.spec.ts` |
| USO-A10 a A12 | `src/domain/exercises.test.ts`, `src/pages/Home.test.tsx`, `src/pages/ExerciseDetail.test.tsx` |
| USO-A13 a A18 | `src/ui/Shells.test.tsx`, `src/pages/Account.test.tsx`, `src/app/router.test.tsx`, `e2e/navigation.spec.ts` |
| USO-A19 a A22 | `src/build/brandHtml.test.ts`, `src/ui/ShareApp.test.tsx`, `src/pages/Account.test.tsx` |

## Riesgos

- **iPhone real:** el zoom al enfocar y la lectura del QR no se pueden probar en Chromium. Quedan 👤.
- **«Nuevo» depende de la fecha de alta del perfil.** Un perfil sin fecha no muestra el tag; es el error menos molesto.
- **El aviso «Guardado» puede preceder a un rechazo del servidor.** Es el costo de no esperar; OFF-A5 lo cubre.
