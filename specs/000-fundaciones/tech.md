# Spec técnica 000 — Fundaciones

> Agnóstica de stack: define arquitectura, contratos y reglas. Las tecnologías se eligen en `plan.md`.

## 1. Arquitectura lógica

```
UI (pantallas + componentes)
   │ usa
Hooks / estado de vista  ──suscripción──►  Puertos (interfaces)
   │                                         ├─ AuthService
Dominio puro (sin I/O)                      ├─ AccountRepository
   límites · esquemas · reglas              └─ ExercisesRepository
                                                 │ implementa
                                          Adaptadores de plataforma ──► Identidad / Datos / Hosting
                                                                         ▲
                                                           Reglas de autorización (deny-by-default)
```

Reglas de dependencia:

- **Dominio** no importa nada de UI ni de plataforma. Es 100 % testeable unitariamente.
- **UI** depende solo de puertos y dominio, nunca de la plataforma: se testea con *fakes* en memoria.
- **Adaptadores** implementan los puertos sobre la plataforma elegida y se testean contra emuladores.
- Un contexto de inyección provee las implementaciones (reales en la app, fakes en tests).

## 2. Puertos (contratos)

Todos los errores que cruzan un puerto son `AppError` (ver §5). Las firmas son conceptuales.

```
AuthService
  onChange(cb(user | null)) → unsubscribe
  registerWithEmail({email, password, alias}) → AuthUser
  signInWithEmail(email, password) → AuthUser
  signInWithGoogle() → AuthUser | null        // null = cancelado o se inició un redirect
  sendPasswordReset(email) → void             // resuelve igual exista o no el email
  reauthenticate(password?) → void
  signOut() → void                            // borra los datos locales del dispositivo
  deleteAccount() → void

AuthUser = { uid, email | null, emailVerified, displayName | null, provider: 'google' | 'password' }   // provider: FE-6, 002 plan §1

AccountRepository
  ensureSeeded(uid, alias, today) → 'created' | 'existing'   // idempotente
  getProfile(uid) → { alias } | null
  deleteAllData(uid) → void

ExercisesRepository
  watchList(onData(items, meta), onError) → unsubscribe
  watchDetail(id, onData(detail | null, meta), onError) → unsubscribe
  create(input) → WriteResult<id>
  rename(id, name) → WriteResult
  updateMeta(id, meta) → WriteResult
  remove(id) → WriteResult
  addEntry(id, input) → WriteResult<entryId>
  updateEntry(id, entryId, input) → WriteResult
  removeEntry(id, entryId) → WriteResult      // rechaza LAST_ENTRY si es el único

CatalogRepository                             // v2: ver 009 tech §2 (también isAdmin, keepOrphan y los cambios de ExercisesRepository)

WriteResult<T> = { value: T, synced: Promise<void> }
  // value: disponible apenas la escritura queda aplicada localmente (también sin señal)
  // synced: resuelve cuando el servidor la confirma; rechaza si la rechaza
meta = { pending: boolean }   // hay escrituras locales sin confirmar en lo observado
```

Lecturas **reactivas** (suscripción): la UI nunca "recarga" tras escribir; el cambio llega por la suscripción.

## 3. Modelo de datos conceptual

Jerárquico por usuario; ningún dato de un usuario se comparte con otro. _(Enmienda v2: además existe el **catálogo del profe**, legible por toda cuenta y escrito solo por el admin; modelo completo en `009 tech` §1.)_

```
User (id = uid del proveedor de identidad)
  alias: string            2–40
  createdAt: timestamp     asignado por el servidor
  schemaVersion: 1

Exercise (pertenece a un User)
  id: string (opaco, generado)
  name: string             1–60, trim
  gimnastico: bool
  observacion: string|null ≤ 500
  dolor: bool
  current: { rmKg: number|null, reps: int|null, date } | null   // copia del registro vigente
  createdAt: timestamp     inmutable
  updatedAt: timestamp     asignado por el servidor en cada escritura

Entry (pertenece a un Exercise)
  id: string (opaco, generado)
  rmKg: number|null        0 < x ≤ 1000
  reps: int|null           1–1000
  date: 'YYYY-MM-DD'       fecha existente
  comment: string|null     ≤ 300
  createdAt: timestamp     asignado por el servidor, inmutable; desempata el vigente
  series?: { id, reps, kg, date: 'YYYY-MM-DD' }[]   hasta 20 (spec 018, `018 tech` §1)
```

- Cada **registro es una entidad propia** (no un array dentro del ejercicio): permite validar cada uno en la capa confiable y escalar el historial. Las **series** sí van en un array dentro de su registro _(enmienda 2026-12-22, spec 018)_: tienen tope, nadie las consulta sueltas y se agregan o borran de a una, así que las reglas validan cada una sin sumar lecturas.
- `current` está **desnormalizado** en el ejercicio para listar la Home con una sola consulta. Lo mantiene la capa de datos (spec 004).
- Índice necesario: registros de un ejercicio por `date desc, createdAt desc`.
- IDs opacos de tipo string en toda la app (rutas incluidas).

## 4. Límites (fuente única)

Un único módulo de dominio exporta los límites; lo usan los esquemas del cliente y las tablas de tests de las reglas de autorización (valor máximo pasa, máximo + 1 falla).

| Campo | Regla |
| --- | --- |
| alias | 2–40 caracteres tras trim; regex `^[\p{L}\p{N} ._-]+$` (letras con o sin acento, números, espacio, punto, guion, guion bajo) |
| email | formato válido; se normaliza con trim + minúsculas |
| password | 8–128 caracteres |
| exerciseName | 1–60 tras trim |
| comment | ≤ 300 tras trim; vacío → `null` |
| observacion | ≤ 500 tras trim; vacío → `null` |
| rmKg | número > 0 y ≤ 1000 |
| reps | entero ≥ 1 y ≤ 1000 |
| date | `^\d{4}-\d{2}-\d{2}$` **y** fecha existente (rechaza `2026-02-29`, `2026-13-01`, `2026-1-01`; acepta `2024-02-29`) |
| ~~RM inicial de precarga~~ | ~~20 kg~~ _(retirado en la v2: el catálogo no trae marcas)_ |
| estimateReps | entero 1–20 (spec 010) |
| accessCode | 6–20, solo `A-Z` y `0-9`; lo tipeado se pasa a mayúsculas y sin espacios (spec 016) |
| accessMessage | ≤ 300 tras trim; vacío → `null` (spec 016) |
| series | hasta 20 por registro; `reps` y `kg` con los límites de `reps` y `rmKg` (spec 018) |

## 5. Errores

```
AppError { code: string, message: string (texto para el usuario), fields?: Record<campo, string[]> }
```

| code | Mensaje | Origen |
| --- | --- | --- |
| `VALIDATION` | "Revisá los datos ingresados." + `fields` | Validación de dominio |
| `EMAIL_TAKEN` | "Ya existe una cuenta con ese email." (también en `fields.email`) | Registro |
| `BAD_CREDENTIALS` | "Email o contraseña incorrectos." | Login (credencial mala o email inexistente: **mismo** mensaje) |
| `NETWORK` | "Necesitás conexión para esto. Revisá tu señal y probá de nuevo." | Operación que requiere red |
| `CANCELLED` | "Se canceló el inicio de sesión." | Usuario cerró el flujo de Google (no se muestra como error) |
| `RATE_LIMITED` | "Demasiados intentos. Esperá unos minutos." | Anti-abuso |
| `QUOTA` | "La app llegó al límite de uso de hoy. Lo que registres queda guardado en el celular y se sincroniza después." | Cupo diario agotado en una operación que requiere red (LEC-A1, spec 017) |
| `REAUTH_REQUIRED` | "Por seguridad, volvé a identificarte para continuar." | Operación sensible |
| `USE_ORIGINAL_METHOD` | "Ya tenés una cuenta con ese email. Entrá con el método que usaste al registrarte." | Conflicto de proveedor |
| `LAST_ENTRY` | "Es el único registro del ejercicio. Si querés sacarlo, eliminá el ejercicio completo." | Borrar registro |
| `CATALOG_READ_ONLY` | "Este ejercicio lo carga el profe: solo podés registrar tus marcas." | Editar un ejercicio del catálogo (v2, `009 tech` §5) |
| `ACCESS_CODE` | "El código no es correcto. Pedile el actual a tu profe." | Cargar un código de acceso que no es el vigente (ACC-A4, spec 016) |
| `ACCESS_REQUIRED` | "Para ver los ejercicios del box necesitás el código de acceso." | El servidor niega el catálogo y no hay copia que mostrar (ACC-A8, spec 016) |
| `SYNC_FAILED` | "No pudimos guardar un cambio. Revisá los datos y probá de nuevo." | Escritura rechazada al sincronizar |
| `ERROR` | "Ocurrió un error inesperado." | Cualquier otro |

- Los errores de la plataforma se **mapean** a estos códigos en el adaptador; ningún detalle interno llega a la UI.
- UI: `VALIDATION` → primer mensaje de cada campo bajo su input; resto → banner.

## 6. Autorización (invariantes de la capa confiable)

- **R1** Todo lo no listado se niega.
- **R2** Todo dato bajo un usuario exige identidad autenticada == dueño. Un visitante sin sesión no lee ni escribe nada. Prohibidas las consultas que crucen usuarios (p. ej. "todos los registros de todos").
- **R3** User: alta con exactamente `{alias, createdAt, schemaVersion}`, `createdAt` = hora del servidor; modificación negada (editar perfil fuera de alcance); baja permitida al dueño. _(enmienda 2026-12-22, spec 016)_ El dueño modifica su alias, o carga el código de acceso vigente; nada más. Detalle en `016 tech` §2, con R8 y R9 (`access` y `accessSecret`).
- **R4** Exercise: solo campos permitidos, tipos y límites de §4; `updatedAt` = hora del servidor; `createdAt` inmutable.
- **R5** Entry: ídem, con validación de fecha existente; `createdAt` = hora del servidor al crear e inmutable. _(enmienda 2026-12-22, spec 018)_ Las series se agregan o borran de a una, sin tocar otro campo: `018 tech` §2.
- **R6, R7 y R4'** _(v2)_: `admins` (solo el propio, sin escritura), `catalog` (lee toda cuenta, escribe el admin, sin borrado físico) y las dos formas de Exercise (`own` / vínculo `catalog`). Detalle en `009 tech` §4.
- **Seguridad vs. integridad:** la capa confiable garantiza dueño, forma y límites. Integridad entre entidades (no borrar el último registro, `current` correcto, modo gimnástico vs. kg) la garantiza la capa de dominio/datos con tests: una integridad rota solo afecta datos propios.
- Cada regla se testea: dueño / otro usuario / anónimo × leer / listar / crear / modificar / borrar, más tablas de límites.

## 7. Entornos

| Entorno | Datos | Notas |
| --- | --- | --- |
| Local / tests | Emuladores o instancias locales, proyecto/base aislado que **no puede** tocar recursos reales | Sin atestación del cliente |
| Producción | Proyecto real, región cercana a los usuarios (Sudamérica) | La región suele ser permanente: decisión explícita en el plan |

Sin entornos de preview que usen datos de producción.

## 8. Hosting y cabeceras HTTP

- SPA: toda ruta desconocida sirve `index.html`.
- **CSP** estricta: `default-src 'self'`; `script-src 'self'` + los scripts que la plataforma de identidad y la de anti-abuso cargan por su cuenta; `style-src 'self' 'unsafe-inline'`; `img-src 'self' data:` + la imagen con la que el canal de datos prueba la conectividad; `connect-src 'self'` + solo los orígenes de la plataforma de identidad/datos/anti-abuso; `frame-src 'self'` + los del anti-abuso (el iframe de identidad vive en el mismo dominio); `font-src 'self'`; `frame-ancestors 'none'`; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`. Orígenes exactos y por qué: `inf-5.md` (enmienda INF-5).
- Cabeceras de seguridad estándar (nosniff, referrer-policy, `X-Frame-Options`, `Permissions-Policy`) y `Cross-Origin-Opener-Policy: same-origin-allow-popups` (el popup de identidad necesita el canal con la ventana que lo abrió).
- Caché:
  - Assets con hash de contenido → `public, max-age=31536000, immutable`.
  - `index.html`, service worker, manifest, script de tema → `no-cache`.
  - Imágenes/íconos sin hash → `public, max-age=86400, must-revalidate`.
  - Cualquier respuesta con datos de usuario → `private, no-store`.
- Si la identidad usa rutas de callback en el mismo origen (p. ej. `/__/auth/...`), el service worker **no** debe devolver `index.html` para ellas.

## 9. Estrategia de tests

| Nivel | Qué cubre | Entorno |
| --- | --- | --- |
| Unitario | Dominio puro; mapeo de errores; componentes y pantallas con fakes de los puertos | Sin red |
| Reglas | R1–R5 con matriz de actores × operaciones y tablas de límites | Emulador de datos |
| Integración | Adaptadores reales: paridad funcional, precarga idempotente, cascadas, offline, borrado de cuenta | Emuladores de identidad + datos |
| Manual | Aspecto claro/oscuro, popup real de Google, instalación en dispositivo | Preview local |

Comandos esperados: `test` (todo, con emuladores; gate), `test:unit` (rápido, sin emuladores), `typecheck`.

## 10. CI/CD

- En cada PR: typecheck + suite completa con emuladores.
- En `main`: deploy de reglas, índices y frontend con credencial de servicio guardada como secreto.
- Medir y registrar el tamaño del bundle en el plan.

## 11. Trazabilidad

Cada criterio `XXX-An` de cada `spec.md` tiene al menos un test automático (o está declarado como verificación manual en `tasks.md`). El `plan.md` de cada feature incluye la tabla criterio → nivel de test.
