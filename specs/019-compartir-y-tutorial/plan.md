# Plan 019 — Compartir la app y las marcas, y tutorial

> Implementa [`spec.md`](spec.md). Tareas `FE-67` a `FE-71` en `docs/ACTION_PLAN.md`, fase 11.

**Objetivo:** que un atleta comparta la app y sus marcas, encuentre lo que le falta cargar y entienda la página del ejercicio.

**Arquitectura:** textos y reglas puras en `src/domain/`; lo que toca al navegador (canvas, portapapeles, menú de compartir) en `src/lib/`; pantallas en `src/ui/`. Sin cambios en Firestore, reglas ni puertos. Sin dependencias nuevas (Art. III).

## Decisiones

1. **Ofrecer compartir:** `newRecord(entries, id, gimnastico)` en `src/domain/entries.ts` → `{ value, gain } | null`. Solo si `id` es la vigente y su valor supera al mejor de las demás; `gain` es `null` si no hay otra con valor.
2. **Textos** en `src/domain/share.ts`: `athleteInvitationText()` y `markPostText(mark)`, con `SharedMark = { name; gimnastico; value; gain; fresh }`.
3. **Imagen con canvas** (`src/lib/markImage.ts`): `drawMark(canvas, mark)` y `toImageFile(canvas, name)`. Un SVG convertido a imagen no carga Montserrat. Los colores salen de los tokens con `getComputedStyle` sobre el canvas con `data-theme="dark"`: ni un hex en el código (Art. II). El mismo canvas es la vista previa: no hace falta `blob:` en la `img-src` de la CSP.
4. **Zona segura 4:5:** de 1080 × 1920, el contenido va entre y = 285 e y = 1635.
5. **Archivo listo antes del toque:** Safari rechaza `share()` si se arma la imagen después del gesto. Se dibuja al abrir el diálogo y el botón espera en carga.
6. **Solo `files` en `share()`,** y `writeText` antes, sin esperarlo, dentro del mismo toque.
7. **Compu = descargar:** `canShare({ files })` y `(pointer: coarse)`.
8. **Tutorial** (`src/ui/Tour.tsx`): un `<dialog>` con `showModal()`, como `Modal`: página inerte, foco y Escape los pone el navegador. Cubre la pantalla; el recorte es una sombra de `overlay` alrededor de la parte señalada. Las partes se marcan con `data-tour="{id}"` y se recorren las que existen. Se descartó CSS anchor positioning: sin soporte en Firefox ni en iPhone anteriores a iOS 27.
9. **Posición del globo** en una función pura, `placeBubble` (`src/ui/tourPlacement.ts`).

## Verificación constitucional

- Art. I: una mano; el ofrecimiento no tapa ni toma el foco; la card de compartir va debajo de la calculadora y no baja el dial (E2E de USO-A4 a 360 × 640).
- Art. II: tokens también en la imagen. Art. VI: la imagen es igual en los dos temas; tutorial y diálogos, en claro y oscuro.
- Art. IV: el atleta no lee el código (R9 no cambia). Nada sale del dispositivo sin que la persona lo mande.
- Regla 3: nada espera al servidor.

## Criterio → test

| Criterio | Test |
| --- | --- |
| COM-A1..A3 | `Account.test.tsx`, `ShareApp.test.tsx`, `share.test.ts`, `e2e/share.spec.ts` |
| COM-A4, A5 | `entries.test.ts`, `SavedNotice.test.tsx`, `ExerciseDetail.test.tsx`, `e2e/share-mark.spec.ts` |
| COM-A6, A9..A11 | `ShareMarkDialog.test.tsx`, `src/lib/share.test.ts`, `e2e/share-mark.spec.ts` |
| COM-A7 | `src/lib/markImage.test.ts`, `e2e/share-mark.spec.ts` (tamaño y fondo del PNG) |
| COM-A8 | `share.test.ts` |
| COM-A12 | `e2e/share-mark.spec.ts` (sin señal) |
| COM-A13..A17 | `Tour.test.tsx`, `tourPlacement.test.ts`, `ExerciseDetail.test.tsx`, `e2e/tour.spec.ts` |
| COM-A18 | `exercises.test.ts`, `Home.test.tsx` |

Manual (`REL-6` 👤): que Instagram y Facebook aparezcan en el menú y reciban la imagen, en un Android y un iPhone.
