# Tech 016 — Código de acceso y alias editable

> Contratos, modelo, reglas y algoritmos de [`spec.md`](spec.md). Sin Cloud Functions (constitución, Art. V): el código se compara dentro de las Security Rules.

## 1. Modelo

```
access/current          { version: int, message: string | null, publishedAt: timestamp }
accessSecret/current    { code: string, version: int }
users/{uid}             + accessCode: string, accessVersion: int, accessAt: timestamp   (opcionales)
```

- **Dos documentos** porque las reglas dan permiso por documento, no por campo: `access/current` lo lee toda cuenta con sesión (para saber si hace falta el código y ver el comentario) y `accessSecret/current`, solo el admin.
- **`version`** es la hora de publicación en milisegundos, `max(Date.now(), anterior + 1)`. Un contador volvería a empezar en 1 si se borran los documentos desde la consola, y los perfiles viejos quedarían habilitados.
- **`accessCode` queda en el perfil** porque las reglas solo comparan lo que se escribe. Ya no sirve cuando el código cambia. Lo leen el dueño y el admin.
- Los perfiles actuales siguen siendo válidos: sin `accessVersion`, la cuenta no está habilitada.

## 2. Reglas

- **R3** _(reemplaza la modificación negada)_ — El dueño puede modificar su perfil de dos maneras, nunca combinadas:
  - **alias:** solo ese campo, con los límites del alta.
  - **código:** solo `accessCode`, `accessVersion` y `accessAt`, con `accessAt` = hora del servidor, y código y versión iguales a los de `accessSecret/current`.
- **R7** _(lectura)_ — El catálogo lo lee una cuenta con sesión si no hay `access/current`, si su `accessVersion` es la vigente o si es admin. La escritura no cambia.
- **R8 `access/current`** — `get`: cuenta con sesión. Alta y modificación: admin, forma exacta, comentario ≤ 300 o `null`, `publishedAt` = hora del servidor, versión > 0 y mayor que la anterior, y **la misma versión en `accessSecret/current` después del lote** (`getAfter`). Sin `list` ni borrado.
- **R9 `accessSecret/current`** — `get`: admin. Alta y modificación: admin, forma exacta, código `^[A-Z0-9]{6,20}$`, versión como en R8 y la misma en `access/current` después del lote. Sin `list` ni borrado.
- **Las marcas y los vínculos propios no exigen código** (ACC-A7): exigirlo perdería una marca cargada sin señal antes del cambio.

Costo: cada consulta del catálogo suma dos lecturas dentro de las reglas (`access/current` y el perfil) y revisar el acceso, una. Con 176 ingresos por día son unas 500 lecturas.

## 3. Límites y errores

`accessCode` 6–20 (`A-Z`, `0-9`), `accessMessage` ≤ 300 tras recortar, vacío → `null`. Viven en `src/domain/limits.ts` (Art. IV.3).

| code | Mensaje | Origen |
| --- | --- | --- |
| `ACCESS_CODE` | "El código no es correcto. Pedile el actual a tu profe." | Cargar un código que no es el vigente |
| `ACCESS_REQUIRED` | "Para ver los ejercicios del box necesitás el código de acceso." | El servidor niega el catálogo y no hay nada guardado que mostrar |

## 4. Dominio (`src/domain/access.ts`, puro)

```ts
export type AccessStatus =
  | { state: 'open' }                               // sin código publicado
  | { state: 'granted' }                            // cargó el vigente
  | { state: 'required'; message: string | null };  // falta

export type Access = { state: 'checking' } | { state: 'allowed' } | { state: 'required'; message: string | null };

export function generateAccessCode(random?: (bytes: Uint8Array) => Uint8Array): string;
export function normalizeAccessCode(typed: string): string;
export function accessStatus(published: { version: number; message: string | null } | null, accessVersion: number | null): AccessStatus;
export function nextAccess(check: AccessStatus | null, last: Access): Access;
```

- `generateAccessCode`: 31 caracteres (sin 0, O, 1, I, L). Los bytes desde 248 se descartan: con el resto de la división algunos saldrían más seguido.
- `nextAccess`: `check` es `null` cuando no se pudo revisar. En ese caso queda lo último que se supo; si no se sabía nada, entra.

## 5. Puertos

```ts
export type PublishedAccess = { code: string; version: number; message: string | null; publishedAt: number };

export interface AccessRepository {
  status(uid: string): Promise<AccessStatus>;
  redeem(uid: string, code: string): Promise<void>;
  published(): Promise<PublishedAccess | null>;       // admin
  publish(input: AccessInput): Promise<void>;         // admin
  enabledCount(version: number): Promise<number>;     // admin
}
// AccountRepository
updateAlias(uid: string, alias: string): Promise<WriteResult<string>>;   // `value`: el alias como quedó
```

- **Todo `AccessRepository` lee del servidor:** la caché respondería «sin código» o un código viejo. Sin señal → `NETWORK`.
- `status`: lee `access/current` y compara con el perfil de la caché. Si no coincide, relee el perfil del servidor: pudo cargarlo en otro dispositivo. En el caso común es una sola lectura.
- **`redeem` y `publish` son transacciones.** Sin red fallan y no queda nada en cola: un `updateDoc` se enviaría más tarde y la pantalla mostraría un acceso que todavía no existe. Es la segunda excepción a la regla 3 de `CLAUDE.md`. Sin red tardan unos segundos en fallar (el SDK reintenta): la pantalla muestra la espera.
- `redeem` traduce `permission-denied` a `ACCESS_CODE`.
- `updateAlias` es una escritura común: vale al instante, también sin señal, y cuenta como pendiente.
- **Catálogo:** un `permission-denied` en `watch` o `get` usa la copia guardada, sin importar su antigüedad; sin copia es `ACCESS_REQUIRED`.

## 6. Sesión

_(Enmienda del 2026-12-22, `FE-35`: iba a ser un campo de `SessionUser`. Vive en la guarda de rutas, así la sesión no depende de un dato que solo mira la pantalla.)_

El acceso lo tiene el hook `useAccess(user)`, que usa la guarda `RequireAccess` entre `RequireAuth` y las pantallas. Se revisa una vez por ingreso, cuando la app vuelve a primer plano en otra fecha local y cuando una pantalla recibe `ACCESS_REQUIRED`. Se guarda en la copia local con su propia clave por cuenta (`readAccess` / `writeAccess`), que se borra al cerrar sesión: con copia se entra al instante; sin copia, `checking` muestra la pantalla de carga hasta saber, **3 segundos como máximo**. Pasado ese tiempo se entra y, si después llega que falta el código, se pide. El admin siempre es `allowed` y no gasta la lectura.

## 7. Tests

- **Dominio:** tablas de `accessStatus` y `nextAccess`; forma y reparto del código generado.
- **Reglas:** permitido y denegado de R3, R7, R8 y R9; límites desde `limits.ts`; código viejo, ajeno y versión sin código; código nuevo deja afuera a todos sin tocar perfiles; marca pendiente después del cambio.
- **Integración:** cada método, y sin red (`NETWORK` y nada pendiente). Sin red se prueba con un puerto cerrado: `disableNetwork` no corta las transacciones ni los conteos.
- **Componentes:** guarda, pantalla del código, pantalla del profe, compartir y alias.
- **E2E** (`TEST-4`): publicar, quedar afuera, cargarlo y volver a ver las marcas.
