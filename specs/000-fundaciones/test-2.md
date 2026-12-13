# TEST-2 · Trazabilidad

**DoD (`ACTION_PLAN`):** cada criterio `XXX-An` apunta a su test o está declarado manual (`000 tech` §11).

## Decisiones

1. **El test cita el criterio.** Un test cubre un criterio si su título o un comentario cercano lleva el id (`IDN-A12`). Las listas (`IDN-A9 y A10`, `REG-A1, A2`) y los rangos (`EJE-A3..A5`, `A3–A5`) se expanden.
2. **Los criterios salen de las specs.** Se leen de `specs/NNN-*/spec.md`: viñetas que empiezan con `**XXX-An**`. No hay lista paralela que se desincronice.
3. **Lo manual se declara en código.** `src/build/traceability.manual.ts` dice qué se verifica a mano y cuándo. Un criterio puede tener tests y además una parte manual.
4. **El gate lo hace cumplir.** `src/build/traceability.repo.test.ts` falla si un criterio queda huérfano, si una declaración manual nombra un id inexistente o si un test cita un id que no existe.
5. **El documento se genera.** `pnpm trace` escribe `docs/TRAZABILIDAD.md`; no se edita a mano.
6. **El autotest del parser no cuenta.** `traceability.test.ts` usa ids reales como ejemplos; se excluye del escaneo para que no tape huecos (pasó con `FUN-A1`).

## Tareas

- [x] T1 · Parser: `extractCriteria` y `extractReferences` con tests (vistos fallar sobre stubs).
- [x] T2 · Declaraciones manuales.
- [x] T3 · Test de repo en el gate.
- [x] T4 · Cubrir huecos: etiquetas en tests existentes y test nuevo de `Register` (OFF-A6).
- [x] T5 · Generador `pnpm trace` y `docs/TRAZABILIDAD.md`.
