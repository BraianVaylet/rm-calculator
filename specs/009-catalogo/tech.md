# Spec técnica 009 — Catálogo del profe

> Amplía `000 tech` §2 (puertos), §3 (modelo), §5 (errores) y §6 (autorización), y reemplaza `003 tech` §3 (precarga). Lo que no se menciona acá sigue igual.

## 1. Modelo de datos

```
Admin (admins/{uid})
  sin campos obligatorios: el rol es que el documento exista
  lo crea el autor en la consola; desde el cliente nunca se escribe

CatalogExercise (catalog/{id})
  name: string             1–60, trim
  gimnastico: bool
  observacion: string|null ≤ 500
  deleted: bool            borrado lógico (CAT-A5): nunca se borra el documento
  createdAt: timestamp     servidor, inmutable
  updatedAt: timestamp     servidor en cada escritura

User (users/{uid})
  schemaVersion: 2         (antes 1; los datos de producción se borraron antes de publicar la v2)

Exercise (users/{uid}/exercises/{id}) — dos formas, según `source`
  propio:   { source: 'own', name, gimnastico, observacion, dolor, current, createdAt, updatedAt }
  vínculo:  { source: 'catalog', current, createdAt, updatedAt }
            id == id del CatalogExercise; nombre, modo y observación salen del catálogo

Entry — sin cambios (users/{uid}/exercises/{id}/entries/{entryId})
```

- **El vínculo usa el mismo id que el catálogo.** Registrar sin señal no necesita buscar "¿ya tengo vínculo para este ejercicio?": la ruta se conoce de antemano.
- **El vínculo existe solo mientras haya marcas.** Lo crea el primer registro y lo borra el borrado del último (CAT-A10). Un vínculo sin marcas no aparece nunca.
- **Borrado lógico** porque el atleta con marcas necesita el nombre y el modo para "Conservar" (CAT-A15) y para mostrar el aviso (CAT-A14).
- **Ids de la precarga del catálogo deterministas** (slug del nombre: `back-sq`, `front-sq`, …): hacen idempotente `ensureSeeded` del catálogo sin un documento marcador.

## 2. Puertos

```
CatalogRepository
  watch(onData(items: CatalogItem[], meta), onError) → unsubscribe     // incluye borrados
  create(input: { name, gimnastico, observacion }) → WriteResult<id>   // solo admin
  update(id, input: { name?, gimnastico?, observacion? }) → WriteResult
  remove(id) → WriteResult                                             // deleted: true
  ensureSeeded() → 'created' | 'existing'                              // requiere red; solo admin

CatalogItem = { id, name, gimnastico, observacion, deleted }

AccountRepository
  ensureSeeded(uid, alias, today) → 'created' | 'existing'   // ahora crea solo el perfil
  isAdmin(uid) → boolean                                     // get(admins/{uid}); false si falla
  …resto sin cambios

ExercisesRepository (cambios)
  ExerciseListItem += { source: 'own' | 'catalog', orphaned: boolean }
  ExerciseDetail   += { source: 'own' | 'catalog', orphaned: boolean }
                      // dolor = false y createdAt del vínculo (o del catálogo si no hay) en los del catálogo
  keepOrphan(id) → WriteResult                               // CAT-A15
  rename / updateMeta sobre source 'catalog' → AppError CATALOG_READ_ONLY
  remove(id) sobre source 'catalog' → borra las marcas y el vínculo del atleta (CAT-A16)
  removeEntry sobre source 'catalog' → sin LAST_ENTRY; si es el último, borra también el vínculo
```

La sesión expone `isAdmin` a la UI (junto al alias, `001 tech`). Se consulta una vez por login y se cachea en memoria. **`isAdmin` solo decide qué se muestra**: autoriza la capa confiable (§4).

## 3. Algoritmos

### `watchList` combinado

```
suscripciones: catalog (todos, borrados incluidos) + users/{uid}/exercises
al cambiar cualquiera:
  para cada c del catálogo:
    v = vínculo con id c.id (puede no existir)
    si !c.deleted → item { id: c.id, name: c.name, gimnastico: c.gimnastico,
                           observacion: c.observacion, dolor: false,
                           current: v?.current ?? null, source: 'catalog', orphaned: false }
    si c.deleted y v existe → ídem con orphaned: true
  para cada propio → item como hoy, source: 'own', orphaned: false
  vínculo sin documento de catálogo → se omite (no debería pasar: el catálogo no se borra físicamente)
meta.pending = pending de cualquiera de las dos
```

El orden y el filtro los aplica la UI con `sortExercises` / `filterByQuery` (`003 tech` §2).

### Escrituras sobre ejercicios del catálogo (sin transacción, funcionan sin señal)

```
addEntry(id, input):
  leer catalog/{id} y el vínculo y sus registros (caché si no hay señal)
  data = prepareEntry(catalog.gimnastico, input)
  lote:
    si no hay vínculo → set vínculo { source:'catalog', current, createdAt: servidor, updatedAt: servidor }
    si hay           → update vínculo { current, updatedAt }
    set entry

removeEntry(id, entryId):
  si queda alguno → lote: delete entry + update current (como hoy)
  si era el último → lote: delete entry + delete vínculo

keepOrphan(id):
  leer catalog/{id} y el vínculo
  update vínculo → { source:'own', name, gimnastico, observacion, dolor:false, current, updatedAt }
  (createdAt se conserva)
```

### Precarga

```
AccountRepository.ensureSeeded(uid, alias, today):     // transacción, como hoy
  si existe User(uid) → 'existing'
  crear User { alias, createdAt: servidor, schemaVersion: 2 } → 'created'

CatalogRepository.ensureSeeded():                      // transacción; solo la llama el admin
  si existe catalog/{slug(DEFAULT_EXERCISES[0])} → 'existing'
  para cada nombre de DEFAULT_EXERCISES:
    crear catalog/{slug(nombre)} { name, gimnastico:false, observacion:null, deleted:false, timestamps }
  → 'created'
```

- Dos transacciones concurrentes: la que pierde escribe sobre documentos que ya existen, R7 lo evalúa como `update` y lo niega (`permission-denied`, no `aborted`: no reintenta). El adaptador relee el marcador y, si existe, devuelve `existing` (CAT-A2; desvío registrado en `DATA-9`).
- Se llama tras el login del admin, con la misma política que la precarga de cuenta: si falla por red, se reintenta en el próximo login.
- `slug(nombre)` = minúsculas, sin acentos, espacios → `-`.

## 4. Autorización (reglas)

Se suma a R1–R5 de `000 tech` §6:

```
isAdmin() = request.auth != null && exists(/admins/$(request.auth.uid))

R6 admins/{uid}
  get: signedInAs(uid)          // la app pregunta solo por sí misma
  list, create, update, delete: negado

R7 catalog/{id}
  get, list: request.auth != null
             // enmienda 2026-12-22 (spec 016): y habilitada, si hay un código publicado; o admin
  create: isAdmin() && validCatalog(nuevo) && createdAt == request.time && deleted == false
  update: isAdmin() && validCatalog(nuevo) && createdAt sin cambios
  delete: negado
  validCatalog: exactamente { name, gimnastico, observacion, deleted, createdAt, updatedAt },
                límites de §4, deleted is bool, updatedAt == request.time

R4' users/{uid}/exercises/{id}  (reemplaza R4)
  propio  (source == 'own'):     forma de R4 + source
  vínculo (source == 'catalog'): exactamente { source, current, createdAt, updatedAt }
  create: dueño && (propio || (vínculo && exists(/catalog/$(id)))) && createdAt == request.time
  update: dueño && createdAt sin cambios && una de:
            propio → propio · vínculo → vínculo · vínculo → propio (keepOrphan)
          (propio → vínculo: negado)
  get, list, delete: dueño (como hoy)

R3' users/{uid}: igual, con schemaVersion == 2
```

- `exists()` cuesta una lectura por evaluación: solo en escrituras del catálogo y en la creación de un vínculo, nunca en las lecturas de la Home.
- El documento del catálogo no valida "quién lo creó": hay un solo rol con escritura.

## 5. Errores

| code | Mensaje | Origen |
| --- | --- | --- |
| `CATALOG_READ_ONLY` | "Este ejercicio lo carga el profe: solo podés registrar tus marcas." | `rename`/`updateMeta` sobre un ejercicio del catálogo (la UI no lo ofrece; es la red de seguridad) |

## 6. Offline

- El catálogo se lee por suscripción y queda en la caché persistente como el resto: sin señal la Home lo muestra igual.
- Las escrituras del admin sobre el catálogo (`create`, `update`, `remove`) son lotes sin lectura: funcionan sin señal y alimentan el indicador de pendientes.
- Requieren red: `CatalogRepository.ensureSeeded` y `AccountRepository.isAdmin` en el primer login (después se cachea en memoria; sin señal y sin dato → `false`: el admin ve la app como atleta hasta tener señal).

## 7. Tests requeridos

| Criterio | Nivel | Caso |
| --- | --- | --- |
| CAT-A1, A17 | Reglas | Matriz admin / atleta / anónimo × get / list / create / update / delete en `admins` y `catalog`; atleta no puede crearse `admins/{uid}`; admin no lee `users/{otro}` |
| CAT-A2 | Integración | 1ª → `created` con 11; 2ª → `existing`; dos en paralelo → 11 |
| CAT-A3, A4, A5 | Componente (fakes) + integración | Formulario del admin sin registro; editar sin "Genera dolor"; borrar → `deleted: true` y vuelve a Home |
| CAT-A7, A12 | Integración | `watchList` fusiona; cambio en el catálogo emite en la suscripción de otro usuario |
| CAT-A8 | Componente | Detalle sin marcas: texto, botón, sin calculadora ni historial |
| CAT-A9 | Integración | Primer registro crea vínculo sin lectura previa; sin red → `value` inmediato y sincroniza |
| CAT-A10 | Integración | Borrar el último registro de un vínculo borra el vínculo; el ítem vuelve a "Sin RM" |
| CAT-A11 | Componente | Sin editar ni eliminar; badge; ruta de edición redirige |
| CAT-A13, A14 | Integración + componente | Borrado sin vínculo → no se lista; con vínculo → `orphaned` y aviso |
| CAT-A15 | Integración + reglas | `keepOrphan` → `source: 'own'` con nombre y marcas; reglas permiten vínculo → propio y niegan propio → vínculo |
| CAT-A16 | Integración | `remove` de un vínculo borra marcas y vínculo, no el catálogo |
| CAT-A18 | Reglas | Nombre `''`/61 y observación 501 fallan en `catalog`; campo extra falla; `deleted: 'si'` falla |
