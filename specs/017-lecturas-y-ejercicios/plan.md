# Plan 017 — Menos lecturas y marcas por ejercicio

> Implementa [`spec.md`](spec.md). Tareas `DATA-20`, `DATA-22`, `DATA-23`, `DOM-18` y `FE-38` en `docs/ACTION_PLAN.md`, bloque M.

## Punto de partida

- La caché de Firestore da velocidad pero no ahorra: pasados 30 minutos sin escuchar una consulta, volver a hacerla se cobra completa.
- `updatedAt` es hora del servidor por regla (R4', R7) en el catálogo y en los ejercicios. Alta, edición y borrado de una marca ya actualizan el `updatedAt` de su ejercicio en el mismo lote. El borrado del catálogo es lógico.
- La lista de atletas ya trae la marca vigente de cada ejercicio de cada atleta, y hoy se descarta.

## Decisiones

1. **Dos PR, cada uno publicable.** A: `DATA-20`, `DATA-22` y `DATA-23`. B: `DOM-18` y `FE-38`.

2. **Las copias son un puerto** (`LocalCopies`, en `src/data/localSnapshot.ts`) que los adaptadores de Firebase reciben. Guardan datos ya convertidos y una **versión** opaca (`segundos.nanosegundos` del `updatedAt`): con milisegundos se perdería precisión y la consulta devolvería siempre lo último.

   ```ts
   export type CatalogCopy = { items: CatalogRecord[]; version: string; fullAt: number };
   export type HistoryCopy = { version: string; entries: RmEntry[] };
   export interface LocalCopies {
     readCatalog(): CatalogCopy | null;
     writeCatalog(copy: CatalogCopy): void;
     readHistory(uid: string, id: string): HistoryCopy | null;
     writeHistory(uid: string, id: string, copy: HistoryCopy | null): void;
   }
   ```

3. **Catálogo** (`src/data/firebase/catalogSource.ts`, compartido por los tres repositorios que lo leen): con copia se escucha `updatedAt > versión`; sin copia, la colección entera.
   - **Al lado se escucha la caché** (`source: 'cache'`, no gasta lecturas), que es de donde salen los cambios sin sincronizar (LEC-A8). La consulta sola no alcanza: el SDK no hace coincidir una hora del servidor pendiente con un `>`. Lo emitido es la copia más lo que hay en la caché, recalculado cada vez: si el servidor rechaza un cambio, el ítem vuelve solo a como estaba.
   - La copia avanza solo con una respuesta del servidor y sin escrituras pendientes. Desde la caché, la consulta puede estar incompleta: guardar la fecha más nueva dejaría un cambio afuera para siempre.
   - `>` y no `>=`: la precarga escribe 11 ítems con la misma hora y con `>=` volverían en cada ingreso. Los de un mismo lote llegan juntos.
   - **Lectura completa cada 30 días** (`limits.ts`): una lectura diaria por persona a cambio de que ninguna copia quede mal para siempre.
   - «Atletas» usa la misma fuente, contra el servidor.

4. **Historial:** se escucha siempre el documento del ejercicio (una lectura) y las marcas solo si hacen falta.
   - Si el `updatedAt` del ejercicio coincide con la versión de la copia, las marcas salen de la copia. Si no coincide, o el ejercicio tiene cambios pendientes, se escucha la colección como hoy.
   - Mientras el ejercicio venga de la caché se muestra la copia, pero no se la da por buena: la confirma o la descarta la respuesta del servidor.
   - La copia se guarda cuando el ejercicio y las marcas vienen del servidor y sin pendientes.
   - Un ejercicio del catálogo sin vínculo no tiene marcas: no se consultan.
   - Una marca propia cambia la versión: el historial se lee completo una vez más. Evitarlo obligaría a suponer que nadie escribió desde otro lado.
   - Alternativa descartada: escuchar solo la caché de Firestore (`source: 'cache'`). Los cambios confirmados quedan como pendientes hasta que otra consulta los trae, y si el navegador borra la caché el historial queda vacío.

5. **Lectura previa a guardar una marca:** el ejercicio se consulta y las marcas salen de la copia con la misma regla. El catálogo sale de la fuente compartida.

6. **Cupo agotado** (`DATA-20`): código `QUOTA`. En el SDK, `resource-exhausted` corta la conexión y las consultas siguen como sin señal; solo las transacciones lo devuelven. Por eso «Atletas» ya muestra la última lectura guardada, y el código nuevo se ve al crear una cuenta.

7. **Por ejercicio** (`DOM-18`): la lectura del día guarda `{ athletes, exercises }`. `summarizeByExercise` es pura y usa los mismos documentos. «Hace más de 90 días» se calcula al mostrar, porque la copia puede ser de otro día.

   ```ts
   export type ExerciseMarks = { id: string; name: string; gimnastico: boolean; marks: AthleteMark[] };
   export type AthleteMark = { uid: string; alias: string; value: number; date: IsoDate };
   ```

8. **Vista** (`FE-38`): `?vista=ejercicios` y `&ejercicio={id}`. La pantalla no se desmonta al cambiar de vista. Las filas de atletas no son links (spec, fuera de alcance).

## Dependencias (Art. III)

Ninguna nueva.

## Verificación constitucional

- **Capas:** las copias se definen en `src/data` sin Firebase; los adaptadores las reciben.
- **Offline-first:** ninguna lectura nueva espera al servidor para mostrar lo que hay. Las escrituras no cambian.
- **Reglas:** no cambian. El catálogo ya se puede listar; el filtro por `updatedAt` usa el índice automático.
- **Privacidad:** las copias llevan el prefijo de `localSnapshot`, que se borra al cerrar sesión, eliminar la cuenta o cambiar de usuario. `SEC-6` lo revisa.

## Cómo se prueba que no se lee

En el emulador no hay contador de lecturas. Los tests cambian un documento **sin** tocar `updatedAt`, algo que la app nunca hace: si el cambio no se ve al reabrir, no se leyó. Con `updatedAt` al día, se tiene que ver.
