# Plan 012 — Profe visible, ícono, barras del sistema y arranque instantáneo

> Implementa [`spec.md`](spec.md). Tareas en `docs/ACTION_PLAN.md`, bloque H (FE-20..FE-24, DATA-12..DATA-14, DOM-13, SEC-3; lectura acotada: DOM-14, DATA-15, FE-27).

## Diagnóstico de la demora al entrar (2026-12-17)

Se leyó el código de `@firebase/auth` 1.13.11 que usa la app (`getAuth` en `src/data/firebase/app.ts`):

1. `getAuth()` registra `browserPopupRedirectResolver`. En **celulares y Safari** (`_shouldInitProactively`), la inicialización **espera** a cargar el iframe `/__/auth/iframe` del `authDomain` (HTML + scripts de Google) antes de leer el usuario guardado.
2. Después corre `tryRedirectSignIn` (busca un resultado de redirect) en cada arranque.
3. Con el usuario guardado, `reloadAndSetCurrentUserOrClear` hace `accounts:lookup` contra la red (y antes, si el token venció —pasa a la hora—, lo refresca).

`onAuthStateChanged` recién emite después de los tres pasos. Firestore tampoco sirve su caché de IndexedDB hasta conocer el usuario. Con señal mala, cada viaje son segundos: **la demora es de Auth, no del endpoint de datos**. Los `onSnapshot` ya emiten desde la caché apenas pueden.

## Decisiones

1. **`initializeAuth` sin resolver** (MEJ-A6), con persistencia `[indexedDBLocalPersistence, browserLocalPersistence]`. El resolver se pasa a mano en popup, redirect y `getRedirectResult`, y este último solo corre si la app marcó en `sessionStorage` que inició un redirect. Saca los pasos 1 y 2.
2. **Copia local de la sesión y de los datos** (MEJ-A7): el paso 3 es del SDK y no se puede saltear, así que la app no lo espera. Se guarda en `localStorage` la última `SessionUser` y la última emisión de `watchList` y de cada `watchDetail`. Al arrancar con copia, la sesión nace `signedIn` y los `watch*` emiten primero la copia y después lo de Firestore (stale-while-revalidate). Es un decorador del puerto en `src/data/` (sin Firebase): la UI no cambia.
3. **Se borra todo** (MEJ-A8) en `signOut`, `deleteAccount` y cuando Auth resuelve `null` u otro uid. Versión en la clave: una copia vieja se ignora.
4. **Ejercicio privado = propio** (MEJ-A5): sin modelo nuevo. El admin ya tiene `users/{uid}/exercises` como cualquiera; la casilla solo elige entre `catalog.create` y `exercises(uid).create`.
5. **Estadísticas de atletas por consultas de una vez** (MEJ-A10, A11): `users` + `collectionGroup('exercises')` + `collectionGroup('entries')` + catálogo, con `getDocs`. El uid y el id del ejercicio salen de la ruta del documento: no hace falta un campo `uid` nuevo. Reglas: `list` solo si `isAdmin()`. Un puerto nuevo `AthletesRepository.load()`; la unión es dominio puro (`src/domain/athletes.ts`).
6. **Tag «ADMINISTRADOR»** = `Badge` con tono nuevo `selected`, mismos tokens que `.bv-pct[aria-pressed="true"]` (como la variante `soft` del botón, 2026-12-16).
7. **Barras del sistema** (MEJ-A4): `theme-color` ya se actualizaba; se suma `color-scheme` en `<html>` (el fondo de `body` ya se propaga al lienzo, también detrás de la barra de navegación con edge-to-edge), y en iPhone `apple-mobile-web-app-status-bar-style` = `default`/`black` según el tema, escrito por `theme-init.js` antes del primer pintado. El manifest no puede depender de la preferencia de cada persona: queda en claro (splash).
9. **Lectura acotada de «Atletas»** (MEJ-A13, reemplaza la decisión 5 en lo que lee): el puerto pasa a `list(adminUid)` + `load(uid)`. `list` lee `users`, `collectionGroup('exercises')` y el catálogo, y decide «activo» con el `current` de cada ejercicio en su modo (kg en común, reps en gimnástico), sin tocar `entries`. `load(uid)` lee `users/{uid}/exercises`, el catálogo y los `entries` solo de los ejercicios con `current`. `useAthleteExercises` guarda en memoria lo ya cargado por uid mientras la pantalla está abierta. Las reglas no cambian (el `list` del admin sobre `{path=**}/exercises` y `entries` ya cubre la ruta de un atleta). Costo con 176 atletas: ~2.800 lecturas al abrir (15 ejercicios c/u) + ~100 por atleta elegido; no crece con el historial.
8. **Ícono**: PNG generados desde `icon.svg` con la mancuerna en `#000` sobre `#fff`; el maskable con margen de zona segura (80 %).

## Riesgos

- `collectionGroup` sin filtros no pide índice compuesto; si producción lo pidiera, el error trae el link para crearlo (se anota en `REL-3`).
- La barra de navegación de Android depende de la versión de Chrome (edge-to-edge desde Android 15). Verificación manual en celular real.
