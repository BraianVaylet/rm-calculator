# Spec técnica 003 — Ejercicios

> **Enmienda v2** (`DEC-5`): la precarga (§1, §3) pasa al catálogo del profe — ver `009 tech` §3; la cuenta nueva crea solo el perfil y ya no hay RM inicial de 20 kg. §5 (imágenes) se retira en `FE-10`. §2 suma filtro y orden.

## 1. Dominio

```
DEFAULT_EXERCISES = ['Back SQ','Front SQ','Snatch','Clean','Split Jerk','DL',
                     'Push Press','Press Militar','Floor Press','Hip Thrust','Thruster']
DEFAULT_RM_KG = 20

defaultSeed(today) → [{ name, entry: { rmKg: 20, reps: null, date: today, comment: null } }] × 11

sortByName(items)  // colación 'es', sensibilidad base (ignora mayúsculas y acentos)
```

`today` es siempre la fecha **local** del dispositivo `YYYY-MM-DD`, nunca derivada de UTC.

## 2. Modelo de vista

```
ExerciseListItem = {
  id, name, gimnastico, observacion, dolor,
  currentRm:   { rmKg, date } | null   // solo si current.rmKg != null
  currentReps: { reps, date } | null   // solo si current.reps != null
}

ExerciseDetail = { id, name, gimnastico, createdAt, observacion, dolor,
                   entries: RmEntry[] /* date desc, createdAt desc */ }
```

- `watchList`: una sola suscripción sobre los ejercicios del usuario; mapea a `ExerciseListItem` y ordena con `sortByName` en el cliente (sin campo extra de orden en los datos). _(v2: además fusiona el catálogo, `009 tech` §3.)_

### Filtro y orden (v2, EJE-A23–A25)

```
normalize(s) = s.normalize('NFD') sin diacríticos, toLowerCase, trim
filterByQuery(items, q) = q vacío → items; si no → items con normalize(name).includes(normalize(q))

SORT_OPTIONS = name | load | updated;  DEFAULT_SORT = name;  clave local 'bv-sort' (inválida → name)
sortExercises(items, option):
  name    → sortByName
  load    → grupos: [con rmKg] desc por rmKg · [gimnásticos con reps] desc por reps · [sin marca]
  updated → [con marca] desc por fecha de la vigente · [sin marca]
  dentro de cada empate → sortByName
```

Funciones puras en `src/domain/exercises.ts`; la UI aplica primero el filtro y después el orden.
- `watchDetail(id)`: suscripción al ejercicio + a sus registros ordenados; emite `null` si el ejercicio no existe.

## 3. Precarga idempotente (`ensureSeeded`)

```
ensureSeeded(uid, alias, today):
  transacción atómica:
    si existe User(uid) → return 'existing'
    crear User { alias, createdAt: servidor, schemaVersion: 1 }
    para cada defaultSeed(today):
       crear Exercise { name, gimnastico:false, observacion:null, dolor:false,
                        current:{ rmKg:20, reps:null, date:today }, timestamps }
       crear Entry    { rmKg:20, reps:null, date:today, comment:null, createdAt: servidor }
  return 'created'
```

- Es la **única** operación que exige atomicidad con lectura (garantiza una sola precarga ante doble toque o dos dispositivos). Ocurre justo tras un login, que ya requiere red.
- Considerar el límite de operaciones por transacción/lote de la plataforma (1 + 11 + 11 = 23 escrituras).
- Si la capa de autorización valida integridad con lecturas adicionales por escritura, verificar que la precarga no exceda los límites de esas lecturas (por eso R3–R5 solo validan forma, ver 000 §6).

## 4. Operaciones

| Operación | Efecto | Validación |
| --- | --- | --- |
| `create(input)` | Crea Exercise + primer Entry (normalizado con `buildEntry`, spec 004) + `current` en un **lote atómico** sin lectura previa (funciona offline) | `createExerciseSchema`; `buildEntry(gimnastico, input)` |
| `rename(id, name)` | Actualiza `name` y `updatedAt` | `name` 1–60 trim |
| `updateMeta(id, meta)` | Actualiza `observacion` (omitida → `null`, vacía tras trim → `null`), `dolor` (omitido → `false`), `gimnastico` (omitido → **mantiene** el actual); `updatedAt` | `metaSchema` |
| `remove(id)` | Borra todos los Entry del ejercicio y el Exercise, en lotes acotados | — |

- Cada escritura devuelve `WriteResult` (000 §2): la UI no espera la confirmación del servidor para avanzar; `synced` alimenta el indicador de pendientes (spec 006).
- `create` devuelve el id generado **localmente** para poder navegar al detalle sin red.
- Cambiar `gimnastico` no reescribe registros ni `current`.

## 5. Imágenes de técnica

Tabla estática nombre normalizado (`trim().toLowerCase()`) → asset:

| Nombre | Asset |
| --- | --- |
| back sq | back-sq |
| front sq, clean | front-sq-clean |
| snatch | snatch |
| split jerk | split-jerk |
| dl | dl |
| push press | push-press |
| press militar | press-militar |
| floor press | floor-press |
| hip thrust | hip-thrust |
| thruster | thruster |

- Formato de imagen optimizado (p. ej. WebP), servido como asset estático con caché, cargado de forma diferida (`lazy`) solo al abrir el modal. Texto alternativo "Demostración de {nombre}".
- Las imágenes fuente están en el repo de referencia (`client/assets/*.png`); se reconvierten en el build o con un script.

## 6. Estados de pantalla

| Pantalla | `undefined` (cargando) | `null` (no existe) | error | datos |
| --- | --- | --- | --- | --- |
| Home | 3 skeletons de 81 px (alto de `ExerciseRow`) | — | banner | vacío → EmptyState; lista + CTA flotante |
| Detalle / Editar | skeletons | EmptyState EJE-A20 | banner | contenido |

## 7. Tests requeridos

| Criterio | Nivel | Caso |
| --- | --- | --- |
| EJE-A1 | Unit | `defaultSeed('2026-12-08')` → 11 en orden, RM 20, fecha dada, reps null |
| EJE-A2 | Integración | 1ª → `created`; 2ª → `existing`; dos en paralelo → exactamente 11 |
| EJE-A4 | Unit + integración | `sortByName` y orden de `watchList` |
| EJE-A5..A8 | Componente (fakes) | Íconos, textos, "Sin RM"/"Sin marca", skeletons, vacío, CTA |
| EJE-A10, A11 | Componente + integración | Validaciones; navega con id; doble submit → 1 alta; sin RM en modo común → `VALIDATION`; gimnástico sin reps → ok |
| EJE-A13..A15 | Componente | "Guardado" 2 s; snapshot posterior no pisa el form |
| EJE-A16 | Integración | Cambiar modo no toca registros |
| EJE-A18 | Integración | `remove` con 501 registros → no queda ninguno |
| EJE-A20 | Componente | `watchDetail` → `null` muestra EmptyState |
| EJE-A21 | Unit | Mapa de imágenes, case-insensitive, Front SQ = Clean, desconocido → null _(se retira en FE-10)_ |
| EJE-A23 | Unit + componente | `filterByQuery` con mayúsculas y acentos; limpiar |
| EJE-A24 | Unit + componente | Tablas de `sortExercises` (empates, gimnásticos, sin marca); preferencia recordada; menú con Escape y click afuera |
| EJE-A25 | Componente | Texto con la búsqueda y botón que limpia |
| EJE-A22 | Reglas | Nombre `''` y 61 → falla, 60 → ok; observación 500 ok / 501 falla; `dolor: 'si'` falla; campo extra falla; `createdAt` inmutable; `updatedAt` = servidor |
